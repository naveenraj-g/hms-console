import { z } from "zod";
import {
  CodeableConceptSchema,
  ContactPointSchema,
  IdentifierSchema,
  PeriodSchema,
  ReferenceSchema,
  emptyPeriod,
  emptyReference,
} from "@/modules/shared/entities/fhir";
import type { TableQueryConfig } from "@/modules/shared/entities/table/search-params";
import { AvailableTimeSchema, NotAvailableSchema } from "./healthcare-service";

/**
 * A PractitionerRole (what a practitioner does for an organization, and where: "Dr Rao, cardiologist at the
 * Heart Clinic, Mon to Fri") as the application sees it: the form model plus the server's id and last-change time.
 */
export type PractitionerRole = TPractitionerRoleForm & {
  id: string;
  /** ISO timestamp of the last change on the FHIR server. */
  lastUpdated?: string;
};

export const practitionerRolesQueryConfig = {
  pageSizes: [10, 20, 50],
  sortableColumns: ["lastUpdated"],
  filterableColumns: ["active"],
  defaultSort: [{ id: "lastUpdated", desc: true }],
  maxSearchLength: 80,
} as const satisfies TableQueryConfig;

const concepts = z.array(CodeableConceptSchema).max(20);
const references = z.array(ReferenceSchema).max(20);

/** The create and edit form, shared by the browser form and the server action. It covers the whole FHIR R4 PractitionerRole. */
export const PractitionerRoleFormSchema = z.object({
  active: z.boolean(),
  /** The person (required for the role to mean anything). */
  practitioner: ReferenceSchema.refine((reference) => reference.reference.length > 0, { path: ["reference"], message: "validation.required" }),
  /** The organization the person works for in this role. */
  organization: ReferenceSchema,
  period: PeriodSchema,
  /** The role itself: doctor, nurse, pharmacist... */
  codes: concepts,
  specialties: concepts,
  locations: references,
  healthcareServices: references,
  telecoms: z.array(ContactPointSchema).max(20),
  identifiers: z.array(IdentifierSchema).max(20),
  availableTimes: z.array(AvailableTimeSchema).max(14),
  notAvailable: z.array(NotAvailableSchema).max(20),
  availabilityExceptions: z.string().trim().max(500),
  endpoints: references,
});
export type TPractitionerRoleForm = z.infer<typeof PractitionerRoleFormSchema>;

export const PractitionerRoleUpdateSchema = PractitionerRoleFormSchema.extend({ id: z.string().regex(/^[A-Za-z0-9\-.]{1,64}$/) });
export type TPractitionerRoleUpdate = z.infer<typeof PractitionerRoleUpdateSchema>;

/** A new role: active, nothing else filled in. A function so each form gets fresh arrays. */
export const emptyPractitionerRoleForm = (): TPractitionerRoleForm => ({
  active: true,
  practitioner: emptyReference(),
  organization: emptyReference(),
  period: emptyPeriod(),
  codes: [],
  specialties: [],
  locations: [],
  healthcareServices: [],
  telecoms: [],
  identifiers: [],
  availableTimes: [],
  notAvailable: [],
  availabilityExceptions: "",
  endpoints: [],
});

/** What the table shows per row (plain strings, ready to render). */
export interface PractitionerRoleRow {
  id: string;
  practitioner: string;
  organization: string;
  role: string;
  specialty: string;
  active: boolean;
  lastUpdated: string;
}
