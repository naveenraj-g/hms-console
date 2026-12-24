import { z } from "zod";
import {
  CodeableConceptSchema,
  IdentifierSchema,
  ReferenceSchema,
  emptyCodeableConcept,
  emptyReference,
} from "@/modules/shared/entities/fhir";
import type { TableQueryConfig } from "@/modules/shared/entities/table/search-params";

/**
 * An ObservationDefinition (a template describing a lab/clinical observation: its code, data type,
 * units, precision, and reference/critical ranges) as the application sees it. FHIR knowledge lives
 * in the mapper, not here.
 */
export type ObservationDefinition = TObservationDefinitionForm & {
  id: string;
  /** ISO timestamp of the last change on the FHIR server. */
  lastUpdated?: string;
};

/** One row in the ObservationDefinitions table: plain strings and counts the UI renders directly. */
export interface ObservationDefinitionRow {
  id: string;
  name: string;
  code: string;
  category: string;
  dataTypes: string;
  unit: string;
  intervalCount: number;
  lastUpdated: string;
}

/** FHIR R4 `ObservationDataType` codes allowed in `ObservationDefinition.permittedDataType`. */
export const OBSERVATION_DATA_TYPES = [
  "Quantity",
  "CodeableConcept",
  "string",
  "boolean",
  "integer",
  "Range",
  "Ratio",
  "SampledData",
  "time",
  "dateTime",
  "Period",
] as const;
export type ObservationDataType = (typeof OBSERVATION_DATA_TYPES)[number];

/** FHIR R4 `ObservationRangeCategory` codes for `qualifiedInterval.category`. */
export const OBSERVATION_RANGE_CATEGORIES = ["reference", "critical", "absolute"] as const;
export type ObservationRangeCategory = (typeof OBSERVATION_RANGE_CATEGORIES)[number];

/** FHIR R4 `AdministrativeGender` codes for `qualifiedInterval.gender`. */
export const OBSERVATION_INTERVAL_GENDERS = ["male", "female", "other", "unknown"] as const;
export type ObservationIntervalGender = (typeof OBSERVATION_INTERVAL_GENDERS)[number];

/** The URL query of the observation definitions table. */
export const observationDefinitionsQueryConfig = {
  pageSizes: [10, 20, 50],
  sortableColumns: ["lastUpdated"],
  filterableColumns: ["dataType"],
  defaultSort: [{ id: "lastUpdated", desc: true }],
  maxSearchLength: 80,
} as const satisfies TableQueryConfig;

const decimalText = z
  .string()
  .trim()
  .regex(/^(-?\d+(\.\d+)?)?$/);

const integerText = z
  .string()
  .trim()
  .regex(/^\d{0,4}$/);

/** A SimpleQuantity as form inputs hold it (value + unit + optional UCUM system/code). */
export const SimpleQuantityFormSchema = z.object({
  value: decimalText,
  unit: z.string().trim().max(50),
  system: z.string().trim().max(300),
  code: z.string().trim().max(50),
});
export type SimpleQuantityForm = z.infer<typeof SimpleQuantityFormSchema>;

export const QuantityRangeFormSchema = z.object({
  low: SimpleQuantityFormSchema,
  high: SimpleQuantityFormSchema,
});
export type QuantityRangeForm = z.infer<typeof QuantityRangeFormSchema>;

/** Quantitative details (units, conversion factor, decimal precision) for `Quantity` observations. */
export const QuantitativeDetailsSchema = z.object({
  customaryUnit: CodeableConceptSchema,
  unit: CodeableConceptSchema,
  conversionFactor: decimalText,
  decimalPrecision: integerText,
});
export type QuantitativeDetails = z.infer<typeof QuantitativeDetailsSchema>;

/** A qualified reference/critical/absolute range for an observation result. */
export const QualifiedIntervalSchema = z.object({
  category: z.enum(["", ...OBSERVATION_RANGE_CATEGORIES]),
  range: QuantityRangeFormSchema,
  context: CodeableConceptSchema,
  appliesTo: z.array(CodeableConceptSchema).max(10),
  gender: z.enum(["", ...OBSERVATION_INTERVAL_GENDERS]),
  age: QuantityRangeFormSchema,
  gestationalAge: QuantityRangeFormSchema,
  condition: z.string().trim().max(500),
});
export type QualifiedInterval = z.infer<typeof QualifiedIntervalSchema>;

const RequiredCodeableConceptSchema = CodeableConceptSchema.refine(
  (concept) => Boolean(concept.text || concept.coding.length > 0),
  { path: ["text"], message: "validation.required" },
);

/**
 * The create and edit form, shared by the browser form and the server action. Covers FHIR R4
 * `ObservationDefinition` elements. Every value is a string, boolean or list of such objects.
 */
export const ObservationDefinitionFormSchema = z.object({
  code: RequiredCodeableConceptSchema,
  categories: z.array(CodeableConceptSchema).max(20),
  identifiers: z.array(IdentifierSchema).max(20),
  preferredReportName: z.string().trim().max(120),
  permittedDataType: z.array(z.enum(OBSERVATION_DATA_TYPES)).max(11),
  multipleResultsAllowed: z.boolean(),
  method: CodeableConceptSchema,
  quantitativeDetails: QuantitativeDetailsSchema,
  qualifiedInterval: z.array(QualifiedIntervalSchema).max(30),
  validCodedValueSet: ReferenceSchema,
  normalCodedValueSet: ReferenceSchema,
  abnormalCodedValueSet: ReferenceSchema,
  criticalCodedValueSet: ReferenceSchema,
});
export type TObservationDefinitionForm = z.infer<typeof ObservationDefinitionFormSchema>;

export const ObservationDefinitionUpdateSchema = ObservationDefinitionFormSchema.extend({
  id: z.string().regex(/^[A-Za-z0-9\-.]{1,64}$/),
});
export type TObservationDefinitionUpdate = z.infer<typeof ObservationDefinitionUpdateSchema>;

export const emptySimpleQuantity = (): SimpleQuantityForm => ({ value: "", unit: "", system: "", code: "" });
export const emptyQuantityRange = (): QuantityRangeForm => ({ low: emptySimpleQuantity(), high: emptySimpleQuantity() });
export const emptyQuantitativeDetails = (): QuantitativeDetails => ({
  customaryUnit: emptyCodeableConcept(),
  unit: emptyCodeableConcept(),
  conversionFactor: "",
  decimalPrecision: "",
});
export const emptyQualifiedInterval = (): QualifiedInterval => ({
  category: "reference",
  range: emptyQuantityRange(),
  context: emptyCodeableConcept(),
  appliesTo: [],
  gender: "",
  age: emptyQuantityRange(),
  gestationalAge: emptyQuantityRange(),
  condition: "",
});

/** A new ObservationDefinition: fresh arrays and empty values. */
export const emptyObservationDefinitionForm = (): TObservationDefinitionForm => ({
  code: emptyCodeableConcept(),
  categories: [],
  identifiers: [],
  preferredReportName: "",
  permittedDataType: ["Quantity"],
  multipleResultsAllowed: false,
  method: emptyCodeableConcept(),
  quantitativeDetails: emptyQuantitativeDetails(),
  qualifiedInterval: [],
  validCodedValueSet: emptyReference(),
  normalCodedValueSet: emptyReference(),
  abnormalCodedValueSet: emptyReference(),
  criticalCodedValueSet: emptyReference(),
});
