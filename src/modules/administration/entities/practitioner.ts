import { z } from "zod";
import {
  AddressFieldsSchema,
  CodeableConceptSchema,
  ContactPointSchema,
  HumanNameSchema,
  IdentifierSchema,
  PeriodSchema,
  ReferenceSchema,
  emptyCodeableConcept,
  emptyPeriod,
  emptyReference,
} from "@/modules/shared/entities/fhir";
import type { TableQueryConfig } from "@/modules/shared/entities/table/search-params";

/**
 * A Practitioner (a doctor, nurse, therapist...: the person, not the job they do at a place; that is a
 * PractitionerRole) as the application sees it: the form model plus the server's id and last-change time.
 */
export type Practitioner = TPractitionerForm & {
  id: string;
  /** ISO timestamp of the last change on the FHIR server. */
  lastUpdated?: string;
};

/** FHIR `administrative-gender`. An empty value means "not recorded". */
export const GENDERS = ["male", "female", "other", "unknown"] as const;

/** `true` and `false`: FHIR `active` is a boolean, so the table's filter has two values. */
export const ACTIVE_FILTER_VALUES = ["true", "false"] as const;

export const practitionersQueryConfig = {
  pageSizes: [10, 20, 50],
  sortableColumns: ["name", "lastUpdated"],
  filterableColumns: ["active", "gender"],
  defaultSort: [{ id: "name", desc: false }],
  maxSearchLength: 80,
} as const satisfies TableQueryConfig;

/** A date or partial date: "", 1980, 1980-05, 1980-05-17. */
const partialDate = z
  .string()
  .trim()
  .regex(/^(\d{4}(-(0[1-9]|1[0-2])(-(0[1-9]|[12]\d|3[01]))?)?)?$/);

/** A professional qualification: a degree, a licence, a certification. */
const QualificationSchema = z.object({
  code: CodeableConceptSchema,
  issuer: ReferenceSchema,
  period: PeriodSchema,
  identifiers: z.array(IdentifierSchema).max(10),
});
export type Qualification = z.infer<typeof QualificationSchema>;

/** The create and edit form, shared by the browser form and the server action. It covers the FHIR R4 Practitioner except the photo. */
export const PractitionerFormSchema = z.object({
  active: z.boolean(),
  names: z.array(HumanNameSchema).min(1, "validation.required").max(10),
  gender: z.enum(["", ...GENDERS]),
  birthDate: partialDate,
  telecoms: z.array(ContactPointSchema).max(20),
  addresses: z.array(AddressFieldsSchema).max(10),
  identifiers: z.array(IdentifierSchema).max(20),
  qualifications: z.array(QualificationSchema).max(30),
  /** Languages the practitioner can communicate in. */
  communications: z.array(CodeableConceptSchema).max(20),
});
export type TPractitionerForm = z.infer<typeof PractitionerFormSchema>;

export const PractitionerUpdateSchema = PractitionerFormSchema.extend({ id: z.string().regex(/^[A-Za-z0-9\-.]{1,64}$/) });
export type TPractitionerUpdate = z.infer<typeof PractitionerUpdateSchema>;

export const emptyQualification = (): Qualification => ({ code: emptyCodeableConcept(), issuer: emptyReference(), period: emptyPeriod(), identifiers: [] });

/** A new practitioner: active, nothing else filled in. A function so each form gets fresh arrays. */
export const emptyPractitionerForm = (): TPractitionerForm => ({
  active: true,
  names: [{ use: "official", text: "", family: "", given: "", prefix: "", suffix: "", period: emptyPeriod() }],
  gender: "",
  birthDate: "",
  telecoms: [],
  addresses: [],
  identifiers: [],
  qualifications: [],
  communications: [],
});

/** What the table shows per row (plain strings, ready to render). */
export interface PractitionerRow {
  id: string;
  name: string;
  gender: string;
  phone: string;
  email: string;
  active: boolean;
  lastUpdated: string;
}
