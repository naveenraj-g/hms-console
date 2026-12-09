import { z } from "zod";
import {
  AddressFieldsSchema,
  CodeableConceptSchema,
  ContactPointSchema,
  HumanNameSchema,
  IdentifierSchema,
  PeriodSchema,
  ReferenceSchema,
  emptyAddress,
  emptyCodeableConcept,
  emptyHumanName,
  emptyPeriod,
  emptyReference,
} from "@/modules/shared/entities/fhir";
import { CLINIC_TIME_ZONE } from "@/modules/shared/entities/clinic-time";
import type { TableQueryConfig } from "@/modules/shared/entities/table/search-params";

/**
 * A Patient as the application sees it: the form model plus the server's id and last-change time.
 * FHIR knowledge lives in the mapper, not here.
 */
export type Patient = TPatientForm & {
  id: string;
  /** ISO timestamp of the last change on the FHIR server. */
  lastUpdated?: string;
};

/** FHIR `administrative-gender`. An empty value means "not recorded". */
export const GENDERS = ["male", "female", "other", "unknown"] as const;
/** FHIR `link-type`: how another patient record relates to this one. */
export const LINK_TYPES = ["replaced-by", "replaces", "refer", "seealso"] as const;
/** `true` and `false`: FHIR `active` is a boolean, so the table's filter has two values. */
export const ACTIVE_FILTER_VALUES = ["true", "false"] as const;

export const patientsQueryConfig = {
  pageSizes: [10, 20, 50],
  sortableColumns: ["name", "birthDate", "lastUpdated"],
  filterableColumns: ["active", "gender"],
  defaultSort: [{ id: "lastUpdated", desc: true }],
  maxSearchLength: 80,
} as const satisfies TableQueryConfig;

/** A date or partial date: "", 1980, 1980-05, 1980-05-17. */
const partialDate = z
  .string()
  .trim()
  .regex(/^(\d{4}(-(0[1-9]|1[0-2])(-(0[1-9]|[12]\d|3[01]))?)?)?$/);

/** A date and time as a `datetime-local` input holds it ("2026-05-17T08:30"), a full FHIR dateTime, or empty. */
const dateTime = z
  .string()
  .trim()
  .regex(/^(\d{4}-\d{2}-\d{2}([T ]\d{2}:\d{2}(:\d{2}(\.\d+)?)?(Z|[+-]\d{2}:\d{2})?)?)?$/);

/** A person to contact about the patient: next of kin, guardian, employer. */
const ContactSchema = z.object({
  relationships: z.array(CodeableConceptSchema).max(10),
  name: HumanNameSchema,
  telecoms: z.array(ContactPointSchema).max(10),
  address: AddressFieldsSchema,
  gender: z.enum(["", ...GENDERS]),
  organization: ReferenceSchema,
  period: PeriodSchema,
});
export type PatientContact = z.infer<typeof ContactSchema>;

/** A language the patient communicates in. */
const CommunicationSchema = z.object({ language: CodeableConceptSchema, preferred: z.boolean() });
export type PatientCommunication = z.infer<typeof CommunicationSchema>;

/** A link to another Patient record (a duplicate that was merged, for example). */
const LinkSchema = z.object({ other: ReferenceSchema, type: z.enum(LINK_TYPES) });
export type PatientLink = z.infer<typeof LinkSchema>;

/** The create and edit form, shared by the browser form and the server action. It covers the FHIR R4 Patient except the photo. */
export const PatientFormSchema = z.object({
  active: z.boolean(),
  names: z.array(HumanNameSchema).min(1, "validation.required").max(10),
  gender: z.enum(["", ...GENDERS]),
  birthDate: partialDate,
  /** Whether the patient has died. With a date and time, FHIR keeps the moment (`deceasedDateTime`), otherwise just the fact. */
  deceased: z.boolean(),
  deceasedDateTime: dateTime,
  /** Part of a multiple birth ("" = not recorded). */
  multipleBirth: z.enum(["", "yes", "no"]),
  /** Order in the multiple birth (1 = first born); only with `multipleBirth` = "yes". */
  birthOrder: z.string().trim().regex(/^\d{0,2}$/),
  maritalStatus: CodeableConceptSchema,
  identifiers: z.array(IdentifierSchema).max(20),
  telecoms: z.array(ContactPointSchema).max(20),
  addresses: z.array(AddressFieldsSchema).max(10),
  contacts: z.array(ContactSchema).max(20),
  communications: z.array(CommunicationSchema).max(10),
  generalPractitioners: z.array(ReferenceSchema).max(10),
  managingOrganization: ReferenceSchema,
  links: z.array(LinkSchema).max(10),
});
export type TPatientForm = z.infer<typeof PatientFormSchema>;

export const PatientUpdateSchema = PatientFormSchema.extend({ id: z.string().regex(/^[A-Za-z0-9\-.]{1,64}$/) });
export type TPatientUpdate = z.infer<typeof PatientUpdateSchema>;

export const emptyPatientContact = (): PatientContact => ({
  relationships: [],
  name: emptyHumanName(),
  telecoms: [],
  address: emptyAddress(),
  gender: "",
  organization: emptyReference(),
  period: emptyPeriod(),
});
export const emptyPatientCommunication = (): PatientCommunication => ({ language: emptyCodeableConcept(), preferred: false });
export const emptyPatientLink = (): PatientLink => ({ other: emptyReference(), type: "seealso" });

/** A new patient: active, nothing else filled in. A function so each form gets fresh arrays. */
export const emptyPatientForm = (): TPatientForm => ({
  active: true,
  names: [{ ...emptyHumanName(), use: "official" }],
  gender: "",
  birthDate: "",
  deceased: false,
  deceasedDateTime: "",
  multipleBirth: "",
  birthOrder: "",
  maritalStatus: emptyCodeableConcept(),
  identifiers: [],
  telecoms: [],
  addresses: [],
  contacts: [],
  communications: [],
  generalPractitioners: [],
  managingOrganization: emptyReference(),
  links: [],
});

/** A person's name as one line: the full text if given, else prefix, given names, family name and suffix. */
export const humanNameText = (name: { text: string; prefix: string; given: string; family: string; suffix: string }) =>
  name.text || [name.prefix, name.given, name.family, name.suffix].filter(Boolean).join(" ").trim();

/** The patient's name for messages and links: the first name that says something, or the id when there is none. */
export const patientDisplayName = (patient: Pick<TPatientForm, "names"> & { id: string }) =>
  humanNameText(patient.names.find((name) => humanNameText(name)) ?? { text: "", prefix: "", given: "", family: "", suffix: "" }) || patient.id;

/**
 * The patient's age in whole years at `now` (clinic time), worked out from a FHIR birth date, which may be only a year
 * ("1966": the year alone is known, so the age is the difference of years) or a year and month. Null when there is none.
 */
export function ageInYears(birthDate: string, now: Date): number | null {
  const match = /^(\d{4})(?:-(\d{2}))?(?:-(\d{2}))?/.exec(birthDate);
  if (!match) return null;
  const parts = new Intl.DateTimeFormat("en-CA", { timeZone: CLINIC_TIME_ZONE, year: "numeric", month: "numeric", day: "numeric" }).formatToParts(now);
  const at = (type: string) => Number(parts.find((part) => part.type === type)?.value);
  let age = at("year") - Number(match[1]);
  if (match[2] && (at("month") < Number(match[2]) || (match[3] && at("month") === Number(match[2]) && at("day") < Number(match[3])))) age -= 1;
  return age >= 0 ? age : null;
}

/** What the table shows per row (plain strings, ready to render). */
export interface PatientRow {
  id: string;
  name: string;
  gender: string;
  birthDate: string;
  /** Age in years worked out from the birth date at the time the page was made, or "". */
  age: string;
  /** The first identifier, e.g. the medical record number. */
  identifier: string;
  phone: string;
  active: boolean;
  deceased: boolean;
  lastUpdated: string;
}
