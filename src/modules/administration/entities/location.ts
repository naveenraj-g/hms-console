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
