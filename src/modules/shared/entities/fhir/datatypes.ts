import { z } from "zod";

/**
 * FHIR R4 datatypes as FORM models, shared by every resource (Organization, Location, Patient, ...).
 *
 * Form models are what inputs hold: every value is a string (empty when not filled in) and lists are
 * arrays of objects (so react-hook-form's field arrays work). The FHIR shape is rebuilt from them in the
 * mappers (`server/fhir/mappers.ts`), which also prune empty values: a FHIR server refuses empty strings.
 * Free-text lists FHIR keeps as arrays (address lines, given names) are one text field here (lines
 * separated by line breaks, names by spaces) and are split in the mapper.
 *
 * Messages are not written here: Zod's issues become translation keys (see entities/validation).
 */

const text = (max: number) => z.string().trim().max(max);

/** A system/code/display triple: one code from a code system. */
export const CodingSchema = z.object({
  system: text(300),
  code: text(100),
  display: text(300),
});
export type Coding = z.infer<typeof CodingSchema>;

/** A coded value, with optional free text. A concept may hold several codings (kept as they are). */
export const CodeableConceptSchema = z.object({
  coding: z.array(CodingSchema).max(10),
  text: text(300),
});
export type CodeableConcept = z.infer<typeof CodeableConceptSchema>;

/**
 * A FHIR date or dateTime as the form holds it: "", a partial date (2026, 2026-12), a date (2026-12-31), or a
 * date and time with or without its offset (2026-12-31T08:30:00+05:30). The date-time picker produces the last form.
 */
const dateOrDateTime = z
  .string()
  .trim()
  .regex(/^(\d{4}(-(0[1-9]|1[0-2])(-(0[1-9]|[12]\d|3[01])([T ]([01]\d|2[0-3]):[0-5]\d(:[0-5]\d(\.\d+)?)?(Z|[+-]([01]\d|2[0-3]):[0-5]\d)?)?)?)?)?$/);

/** True when `start` is not after `end`. Real moments are compared when both parse; otherwise the text (partial dates sort correctly as text). */
function inOrder(start: string, end: string) {
  const a = Date.parse(start.replace(" ", "T"));
  const b = Date.parse(end.replace(" ", "T"));
  return Number.isNaN(a) || Number.isNaN(b) ? start <= end : a <= b;
}

/** A time range. Either end may be empty (open-ended). */
export const PeriodSchema = z
  .object({ start: dateOrDateTime, end: dateOrDateTime })
  .refine((period) => !period.start || !period.end || inOrder(period.start, period.end), {
    path: ["end"],
    message: "validation.periodOrder",
  });
export type Period = z.infer<typeof PeriodSchema>;

/** An identifier in some system: a registration number, a licence, a tax id. */
export const IdentifierSchema = z.object({
  /** FHIR `code`: usual | official | temp | secondary | old. */
  use: text(20),
  type: CodeableConceptSchema,
  /** The namespace (a URI) the value is unique in. */
  system: text(300),
  value: text(200).min(1),
  period: PeriodSchema,
});
export type Identifier = z.infer<typeof IdentifierSchema>;

/** A phone number, email address or other way to reach someone. */
export const ContactPointSchema = z.object({
  /** FHIR `code`: phone | fax | email | pager | url | sms | other. */
  system: text(20),
  value: text(200).min(1),
  /** FHIR `code`: home | work | temp | old | mobile. */
  use: text(20),
  /** Preference order, 1 is highest. Empty or digits. */
  rank: z
    .string()
    .trim()
    .regex(/^\d{0,3}$/),
  period: PeriodSchema,
});
export type ContactPoint = z.infer<typeof ContactPointSchema>;

/** A postal or physical address: the fields only (every part may be empty, e.g. an optional address). */
export const AddressFieldsSchema = z.object({
  /** FHIR `code`: home | work | temp | old | billing. */
  use: text(20),
  /** FHIR `code`: postal | physical | both. */
  type: text(20),
  /** The whole address as one text, when it is not split into parts. */
  text: text(300),
  /** Street lines, one per line break. */
  line: text(300),
  city: text(100),
  district: text(100),
  state: text(100),
  postalCode: text(20),
  country: text(100),
  period: PeriodSchema,
});

/** An address in a list: at least one part must be filled in (an empty row is a mistake, not a value). */
export const AddressSchema = AddressFieldsSchema.refine(
  (a) =>
    [a.text, a.line, a.city, a.district, a.state, a.postalCode, a.country].some(
      Boolean,
    ),
  { path: ["line"], message: "validation.addressEmpty" },
);
export type Address = z.infer<typeof AddressFieldsSchema>;

/** A person's name. */
export const HumanNameSchema = z.object({
  /** FHIR `code`: usual | official | temp | nickname | anonymous | old | maiden. */
  use: text(20),
  /** The whole name as one text. */
  text: text(200),
  family: text(100),
  /** Given names, separated by spaces. */
  given: text(200),
  /** Titles before the name ("Dr"), separated by spaces. */
  prefix: text(100),
  /** Suffixes ("Jr", "MD"), separated by spaces. */
  suffix: text(100),
  period: PeriodSchema,
});
export type HumanName = z.infer<typeof HumanNameSchema>;

/** A link to another resource, with a name to show: `reference` is "Organization/123". */
export const ReferenceSchema = z.object({
  reference: text(200),
  display: text(200),
});
export type Reference = z.infer<typeof ReferenceSchema>;

// -- empty values, for "add a row" and for default values. Functions, so each row is a fresh object. --

export const emptyCodeableConcept = (): CodeableConcept => ({
  coding: [],
  text: "",
});
export const emptyPeriod = (): Period => ({ start: "", end: "" });
export const emptyReference = (): Reference => ({ reference: "", display: "" });

export const emptyIdentifier = (): Identifier => ({
  use: "",
  type: emptyCodeableConcept(),
  system: "",
  value: "",
  period: emptyPeriod(),
});

export const emptyContactPoint = (): ContactPoint => ({
  system: "",
  value: "",
  use: "",
  rank: "",
  period: emptyPeriod(),
});

export const emptyAddress = (): Address => ({
  use: "",
  type: "",
  text: "",
  line: "",
  city: "",
  district: "",
  state: "",
  postalCode: "",
  country: "",
  period: emptyPeriod(),
});

export const emptyHumanName = (): HumanName => ({
  use: "",
  text: "",
  family: "",
  given: "",
  prefix: "",
  suffix: "",
  period: emptyPeriod(),
});
