import { z } from "zod";
import {
  AddressFieldsSchema,
  CodeableConceptSchema,
  CodingSchema,
  ContactPointSchema,
  IdentifierSchema,
  ReferenceSchema,
  emptyAddress,
  emptyCodeableConcept,
  emptyReference,
} from "@/modules/shared/entities/fhir";
import type { HierarchyNodeBase } from "@/modules/shared/entities/hierarchy";
import type { TableQueryConfig } from "@/modules/shared/entities/table/search-params";

/** The days of the week as FHIR codes (a closed list in FHIR R4, so it is fixed here rather than searched). */
export const DAYS_OF_WEEK = ["mon", "tue", "wed", "thu", "fri", "sat", "sun"] as const;
export type DayOfWeek = (typeof DAYS_OF_WEEK)[number];

/**
 * A Location (a building, ward, room, bed, clinic site...) as the application sees it: the form model below
 * plus the server's id and last-change time. FHIR knowledge lives in the mapper, not here.
 */
export type Location = TLocationForm & {
  id: string;
  /** ISO timestamp of the last change on the FHIR server. */
  lastUpdated?: string;
};

/** Location statuses (FHIR `location-status`, a required binding). */
export const LOCATION_STATUSES = ["active", "suspended", "inactive"] as const;

/** The URL query of the locations table: which columns sort or filter, and the page sizes. */
export const locationsQueryConfig = {
  pageSizes: [10, 20, 50],
  sortableColumns: ["name", "lastUpdated"],
  filterableColumns: ["status"],
  defaultSort: [{ id: "name", desc: false }],
  maxSearchLength: 80,
} as const satisfies TableQueryConfig;

/** A coordinate typed as text: empty, or a number within the allowed range. */
const coordinate = (min: number, max: number) =>
  z
    .string()
    .trim()
    .refine((value) => value === "" || (Number.isFinite(Number(value)) && Number(value) >= min && Number(value) <= max), {
      message: "validation.invalidFormat",
    });

/** GPS position. Latitude and longitude go together (FHIR requires both when there is a position). */
const PositionSchema = z
  .object({ latitude: coordinate(-90, 90), longitude: coordinate(-180, 180), altitude: coordinate(-100000, 100000) })
  .superRefine((position, context) => {
    if (position.latitude && !position.longitude) context.addIssue({ code: "custom", path: ["longitude"], message: "validation.required" });
    if (position.longitude && !position.latitude) context.addIssue({ code: "custom", path: ["latitude"], message: "validation.required" });
  });

/** A time of day as HH:MM (what a time input holds), or empty. */
const time = z.string().trim().regex(/^(([01]\d|2[0-3]):[0-5]\d)?$/);

/** When the location is open: some days, all day or between two times. */
const HoursSchema = z.object({
  daysOfWeek: z.array(z.enum(DAYS_OF_WEEK)),
  allDay: z.boolean(),
  openingTime: time,
  closingTime: time,
});
export type Hours = z.infer<typeof HoursSchema>;

const AliasSchema = z.object({ value: z.string().trim().min(1).max(120) });

/**
 * The create and edit form, shared by the browser form and the server action. It covers the whole FHIR R4
 * Location except extensions. Every value is a string, boolean or a list of such objects: what inputs hold.
 */
export const LocationFormSchema = z.object({
  name: z.string().trim().min(1).max(120),
  status: z.enum(LOCATION_STATUSES),
  /** The current state of the place, e.g. housekeeping or occupied (a single coding). */
  operationalStatus: CodingSchema,
  /** `instance` (a specific place) or `kind` (a class of places, such as "any ward"). */
  mode: z.string().trim().max(20),
  description: z.string().trim().max(1000),
  /** What the place is used for (service delivery role). */
  types: z.array(CodeableConceptSchema).max(10),
  /** What the place is: building, ward, room, bed... */
  physicalType: CodeableConceptSchema,
  aliases: z.array(AliasSchema).max(20),
  identifiers: z.array(IdentifierSchema).max(20),
  telecoms: z.array(ContactPointSchema).max(20),
  address: AddressFieldsSchema,
  position: PositionSchema,
  managingOrganization: ReferenceSchema,
  /** The place this one is inside, as a link ("Location/123" and its name). */
  partOf: ReferenceSchema,
  hours: z.array(HoursSchema).max(14),
  availabilityExceptions: z.string().trim().max(500),
  endpoints: z.array(ReferenceSchema).max(20),
});
export type TLocationForm = z.infer<typeof LocationFormSchema>;

export const LocationUpdateSchema = LocationFormSchema.extend({ id: z.string().regex(/^[A-Za-z0-9\-.]{1,64}$/) });
export type TLocationUpdate = z.infer<typeof LocationUpdateSchema>;

export const emptyHours = (): Hours => ({ daysOfWeek: [], allDay: false, openingTime: "", closingTime: "" });

/** A new location: active, nothing else filled in. A function so each form gets fresh arrays. */
export const emptyLocationForm = (): TLocationForm => ({
  name: "",
  status: "active",
  operationalStatus: { system: "", code: "", display: "" },
  mode: "",
  description: "",
  types: [],
  physicalType: emptyCodeableConcept(),
  aliases: [],
  identifiers: [],
  telecoms: [],
  address: emptyAddress(),
  position: { latitude: "", longitude: "", altitude: "" },
  managingOrganization: emptyReference(),
  partOf: emptyReference(),
  hours: [],
  availabilityExceptions: "",
  endpoints: [],
});

/** What the table shows per row (plain strings, ready to render). */
export interface LocationRow {
  id: string;
  name: string;
  /** Kind of place, e.g. "Ward". */
  physicalType: string;
  city: string;
  phone: string;
  status: string;
  lastUpdated: string;
}

/** A node of the location tree (`partOf`): a short summary, the full record is read when it is selected. */
export interface LocationTreeNode extends HierarchyNodeBase {
  /** FHIR location-status: active, suspended or inactive. */
  status: string;
  /** Code of the kind of place (`si`, `wa`, `bd`...), empty when none. */
  physicalTypeCode: string;
  /** Name of the kind of place, e.g. "Ward". */
  physicalType: string;
  /** Code of the bed's operational status (v2-0116: `U`, `O`, ...), empty when none. */
  operationalStatus: string;
}

/** The code system of `Location.physicalType` (FHIR `location-physical-type`). */
export const PHYSICAL_TYPE_SYSTEM = "http://terminology.hl7.org/CodeSystem/location-physical-type";

/**
 * Which kinds of place may contain which, by `Location.physicalType` code: a policy of this application (FHIR
 * leaves it open), keyed by the child's type and listing the types it may sit inside. Site > Building > Level >
 * Wing > Ward or Area > Room > Bed, where a hospital may skip a level (a clinic with no wings); nothing goes
 * inside a Bed and a Site has no parent. A kind that is not listed (a vehicle, a road...) is not restricted.
 */
export const ALLOWED_PARENT_PHYSICAL_TYPES: Readonly<Record<string, readonly string[]>> = {
  si: [],
  bu: ["si"],
  lvl: ["bu", "si"],
  wi: ["lvl", "bu", "si"],
  wa: ["wi", "lvl", "bu", "si"],
  area: ["wa", "wi", "lvl", "bu", "si"],
  ro: ["wa", "wi", "lvl", "bu", "area", "si"],
  bd: ["ro", "wa", "area"],
};

/** The code of a location's kind of place: the one from the physical-type system, else the first code. */
export function physicalTypeCodeOf(concept: { coding: readonly { system: string; code: string }[] }): string {
  return (concept.coding.find((coding) => coding.system === PHYSICAL_TYPE_SYSTEM) ?? concept.coding[0])?.code ?? "";
}

/** The FHIR display of the physical types the policy knows, used when a type is suggested (the terminology search is not asked). */
export const PHYSICAL_TYPE_DISPLAY: Readonly<Record<string, string>> = {
  si: "Site",
  bu: "Building",
  lvl: "Level",
  wi: "Wing",
  wa: "Ward",
  area: "Area",
  ro: "Room",
  bd: "Bed",
};

/** Nothing can be inside a bed. */
export const canContainLocations = (physicalTypeCode: string) => physicalTypeCode !== "bd";

/** Whether a place of kind `childCode` may sit inside one of kind `parentCode`; true when either kind is not covered by the policy. */
export function isAllowedParentType(childCode: string, parentCode: string): boolean {
  const allowed = ALLOWED_PARENT_PHYSICAL_TYPES[childCode];
  if (!allowed || !parentCode) return true;
  return allowed.includes(parentCode);
}

/** The kind of place to suggest for a new location inside a parent of kind `parentCode` (a site when there is no parent). */
export function suggestChildPhysicalType(parentCode?: string): string {
  switch (parentCode) {
    case "si":
      return "bu";
    case "bu":
      return "lvl";
    case "lvl":
      return "wi";
    case "wi":
      return "wa";
    case "wa":
    case "area":
      return "ro";
    case "ro":
      return "bd";
    default:
      return "si";
  }
}
