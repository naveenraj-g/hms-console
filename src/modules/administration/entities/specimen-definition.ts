import { z } from "zod";
import {
  CodeableConceptSchema,
  IdentifierSchema,
  emptyCodeableConcept,
  emptyIdentifier,
} from "@/modules/shared/entities/fhir";
import type { TableQueryConfig } from "@/modules/shared/entities/table/search-params";

/**
 * A SpecimenDefinition (a template describing a sample type to collect, its container, additives,
 * preparation, handling, and rejection criteria) as the application sees it.
 */
export type SpecimenDefinition = TSpecimenDefinitionForm & {
  id: string;
  /** ISO timestamp of the last change on the FHIR server. */
  lastUpdated?: string;
};

/** One row in the SpecimenDefinitions table: plain strings and counts the UI renders directly. */
export interface SpecimenDefinitionRow {
  id: string;
  name: string;
  timeAspect: string;
  collection: string;
  container: string;
  testedCount: number;
  lastUpdated: string;
}

/** FHIR R4 `SpecimenContainedPreference` codes for `typeTested.preference`. */
export const SPECIMEN_PREFERENCES = ["preferred", "alternate"] as const;
export type SpecimenPreference = (typeof SPECIMEN_PREFERENCES)[number];

/** The URL query of the specimen definitions table. */
export const specimenDefinitionsQueryConfig = {
  pageSizes: [10, 20, 50],
  sortableColumns: ["lastUpdated"],
  filterableColumns: [],
  defaultSort: [{ id: "lastUpdated", desc: true }],
  maxSearchLength: 80,
} as const satisfies TableQueryConfig;

const decimalText = z
  .string()
  .trim()
  .regex(/^(-?\d+(\.\d+)?)?$/);

export const SpecimenQuantityFormSchema = z.object({
  value: decimalText,
  unit: z.string().trim().max(50),
  system: z.string().trim().max(300),
  code: z.string().trim().max(50),
});
export type SpecimenQuantityForm = z.infer<typeof SpecimenQuantityFormSchema>;

export const SpecimenRangeFormSchema = z.object({
  low: SpecimenQuantityFormSchema,
  high: SpecimenQuantityFormSchema,
});
export type SpecimenRangeForm = z.infer<typeof SpecimenRangeFormSchema>;

export const SpecimenAdditiveSchema = z.object({
  additiveCodeableConcept: CodeableConceptSchema,
});
export type SpecimenAdditive = z.infer<typeof SpecimenAdditiveSchema>;

export const SpecimenHandlingSchema = z.object({
  temperatureQualifier: CodeableConceptSchema,
  temperatureRange: SpecimenRangeFormSchema,
  maxDuration: SpecimenQuantityFormSchema,
  instruction: z.string().trim().max(500),
});
export type SpecimenHandling = z.infer<typeof SpecimenHandlingSchema>;

export const SpecimenContainerSchema = z
  .object({
    material: CodeableConceptSchema,
    type: CodeableConceptSchema,
    cap: CodeableConceptSchema,
    description: z.string().trim().max(500),
    capacity: SpecimenQuantityFormSchema,
    minimumVolumeQuantity: SpecimenQuantityFormSchema,
    minimumVolumeString: z.string().trim().max(120),
    additive: z.array(SpecimenAdditiveSchema).max(10),
    preparation: z.string().trim().max(500),
  })
  .refine(
    (c) =>
      !(
        c.minimumVolumeString &&
        (c.minimumVolumeQuantity.value ||
          c.minimumVolumeQuantity.unit ||
          c.minimumVolumeQuantity.system ||
          c.minimumVolumeQuantity.code)
      ),
    { path: ["minimumVolumeString"], message: "validation.exclusiveMinimumVolume" },
  );
export type SpecimenContainer = z.infer<typeof SpecimenContainerSchema>;

export const SpecimenTypeTestedSchema = z.object({
  isDerived: z.boolean(),
  type: CodeableConceptSchema,
  preference: z.enum(SPECIMEN_PREFERENCES),
  container: SpecimenContainerSchema,
  requirement: z.string().trim().max(500),
  retentionTime: SpecimenQuantityFormSchema,
  rejectionCriterion: z.array(CodeableConceptSchema).max(20),
  handling: z.array(SpecimenHandlingSchema).max(10),
});
export type SpecimenTypeTested = z.infer<typeof SpecimenTypeTestedSchema>;

const OptionalIdentifierSchema = IdentifierSchema.extend({
  value: z.string().trim().max(200),
});

const RequiredCodeableConceptSchema = CodeableConceptSchema.refine(
  (concept) => Boolean(concept.text || concept.coding.length > 0),
  { path: ["text"], message: "validation.required" },
);

/**
 * The create and edit form, shared by the browser form and the server action. Covers FHIR R4 `SpecimenDefinition`.
 * Not covered (an edit would remove them, the update replaces `typeTested`): `typeTested.testingDestination` and
 * `typeTested.container.additive.additiveReference`. Our own definitions use neither.
 */
export const SpecimenDefinitionFormSchema = z.object({
  identifier: OptionalIdentifierSchema,
  typeCollected: RequiredCodeableConceptSchema,
  patientPreparation: z.array(CodeableConceptSchema).max(20),
  timeAspect: z.string().trim().max(120),
  collection: z.array(CodeableConceptSchema).max(20),
  typeTested: z.array(SpecimenTypeTestedSchema).max(20),
});
export type TSpecimenDefinitionForm = z.infer<typeof SpecimenDefinitionFormSchema>;

export const SpecimenDefinitionUpdateSchema = SpecimenDefinitionFormSchema.extend({
  id: z.string().regex(/^[A-Za-z0-9\-.]{1,64}$/),
});
export type TSpecimenDefinitionUpdate = z.infer<typeof SpecimenDefinitionUpdateSchema>;

export const emptySpecimenQuantity = (): SpecimenQuantityForm => ({ value: "", unit: "", system: "", code: "" });
export const emptySpecimenRange = (): SpecimenRangeForm => ({
  low: emptySpecimenQuantity(),
  high: emptySpecimenQuantity(),
});
export const emptySpecimenAdditive = (): SpecimenAdditive => ({
  additiveCodeableConcept: emptyCodeableConcept(),
});
export const emptySpecimenHandling = (): SpecimenHandling => ({
  temperatureQualifier: emptyCodeableConcept(),
  temperatureRange: emptySpecimenRange(),
  maxDuration: emptySpecimenQuantity(),
  instruction: "",
});
export const emptySpecimenContainer = (): SpecimenContainer => ({
  material: emptyCodeableConcept(),
  type: emptyCodeableConcept(),
  cap: emptyCodeableConcept(),
  description: "",
  capacity: emptySpecimenQuantity(),
  minimumVolumeQuantity: emptySpecimenQuantity(),
  minimumVolumeString: "",
  additive: [],
  preparation: "",
});
export const emptySpecimenTypeTested = (): SpecimenTypeTested => ({
  isDerived: false,
  type: emptyCodeableConcept(),
  preference: "preferred",
  container: emptySpecimenContainer(),
  requirement: "",
  retentionTime: emptySpecimenQuantity(),
  rejectionCriterion: [],
  handling: [],
});

/** A new SpecimenDefinition: fresh arrays and empty values. */
export const emptySpecimenDefinitionForm = (): TSpecimenDefinitionForm => ({
  identifier: emptyIdentifier(),
  typeCollected: emptyCodeableConcept(),
  patientPreparation: [],
  timeAspect: "",
  collection: [],
  typeTested: [],
});

