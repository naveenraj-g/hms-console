import { z } from "zod";
import {
  CodeableConceptSchema,
  ContactPointSchema,
  IdentifierSchema,
  PeriodSchema,
  ReferenceSchema,
  emptyCodeableConcept,
  emptyPeriod,
  emptyReference,
} from "@/modules/shared/entities/fhir";
import type { TableQueryConfig } from "@/modules/shared/entities/table/search-params";
import { DAYS_OF_WEEK } from "./location";

/**
 * A HealthcareService (a service a hospital or clinic offers: "Cardiology outpatient", "Blood tests") as the
 * application sees it: the form model below plus the server's id and last-change time. FHIR knowledge lives
 * in the mapper, not here.
 */
export type HealthcareService = THealthcareServiceForm & {
  id: string;
  /** ISO timestamp of the last change on the FHIR server. */
  lastUpdated?: string;
};

/** The "Active" filter of the table: FHIR `active` is a boolean, so the filter has two values. */
export const SERVICE_ACTIVE_VALUES = ["true", "false"] as const;

/** The URL query of the services table: which columns sort or filter, and the page sizes. */
export const healthcareServicesQueryConfig = {
  pageSizes: [10, 20, 50],
  sortableColumns: ["name", "lastUpdated"],
  filterableColumns: ["active"],
  defaultSort: [{ id: "name", desc: false }],
  maxSearchLength: 80,
} as const satisfies TableQueryConfig;

/** A time of day as HH:MM (what a time input holds), or empty. */
const time = z.string().trim().regex(/^(([01]\d|2[0-3]):[0-5]\d)?$/);

/** When the service is available: some days, all day or between two times. */
export const AvailableTimeSchema = z.object({
  daysOfWeek: z.array(z.enum(DAYS_OF_WEEK)),
  allDay: z.boolean(),
  startTime: time,
  endTime: time,
});
export type AvailableTime = z.infer<typeof AvailableTimeSchema>;

/** A period when the service is NOT available (a holiday, maintenance), with the reason shown to people. */
export const NotAvailableSchema = z.object({
  description: z.string().trim().max(300),
  during: PeriodSchema,
});
export type NotAvailable = z.infer<typeof NotAvailableSchema>;

/** Who may use the service: a coded condition and/or a description. */
const EligibilitySchema = z.object({
  code: CodeableConceptSchema,
  comment: z.string().trim().max(1000),
});
export type Eligibility = z.infer<typeof EligibilitySchema>;

const concepts = z.array(CodeableConceptSchema).max(20);
const references = z.array(ReferenceSchema).max(20);

/**
 * The create and edit form, shared by the browser form and the server action. It covers the FHIR R4
 * HealthcareService except the photo and extensions. Every value is a string, boolean or a list of such
 * objects: what inputs hold.
 */
export const HealthcareServiceFormSchema = z.object({
  name: z.string().trim().min(1).max(120),
  active: z.boolean(),
  /** Short note shown with the service. */
  comment: z.string().trim().max(500),
  /** Longer details, in Markdown. */
  extraDetails: z.string().trim().max(4000),
  appointmentRequired: z.boolean(),
  providedBy: ReferenceSchema,
  categories: concepts,
  types: concepts,
  specialties: concepts,
  programs: concepts,
  characteristics: concepts,
  communications: concepts,
  referralMethods: concepts,
  serviceProvisionCodes: concepts,
  eligibility: z.array(EligibilitySchema).max(20),
  locations: references,
  coverageAreas: references,
  identifiers: z.array(IdentifierSchema).max(20),
  telecoms: z.array(ContactPointSchema).max(20),
  availableTimes: z.array(AvailableTimeSchema).max(14),
  notAvailable: z.array(NotAvailableSchema).max(20),
  availabilityExceptions: z.string().trim().max(500),
  endpoints: references,
});
export type THealthcareServiceForm = z.infer<typeof HealthcareServiceFormSchema>;

export const HealthcareServiceUpdateSchema = HealthcareServiceFormSchema.extend({ id: z.string().regex(/^[A-Za-z0-9\-.]{1,64}$/) });
export type THealthcareServiceUpdate = z.infer<typeof HealthcareServiceUpdateSchema>;

export const emptyAvailableTime = (): AvailableTime => ({ daysOfWeek: [], allDay: false, startTime: "", endTime: "" });
export const emptyNotAvailable = (): NotAvailable => ({ description: "", during: emptyPeriod() });
export const emptyEligibility = (): Eligibility => ({ code: emptyCodeableConcept(), comment: "" });

/** A new service: active, nothing else filled in. A function so each form gets fresh arrays. */
export const emptyHealthcareServiceForm = (): THealthcareServiceForm => ({
  name: "",
  active: true,
  comment: "",
  extraDetails: "",
  appointmentRequired: false,
  providedBy: emptyReference(),
  categories: [],
  types: [],
  specialties: [],
  programs: [],
  characteristics: [],
  communications: [],
  referralMethods: [],
  serviceProvisionCodes: [],
  eligibility: [],
  locations: [],
  coverageAreas: [],
  identifiers: [],
  telecoms: [],
  availableTimes: [],
  notAvailable: [],
  availabilityExceptions: "",
  endpoints: [],
});

/** What the table shows per row (plain strings, ready to render). */
export interface HealthcareServiceRow {
  id: string;
  name: string;
  /** First category, e.g. "Counselling". */
  category: string;
  /** First specialty, e.g. "Cardiology". */
  specialty: string;
  /** Who provides it (organization name). */
  providedBy: string;
  appointmentRequired: boolean;
  active: boolean;
  lastUpdated: string;
}
