import { z } from "zod";
import {
  CodeableConceptSchema,
  IdentifierSchema,
  ReferenceSchema,
  emptyCodeableConcept,
  emptyReference,
} from "@/modules/shared/entities/fhir";
import type { TableQueryConfig } from "@/modules/shared/entities/table/search-params";

export const MEDICATION_STATUSES = ["active", "inactive", "entered-in-error"] as const;
export type MedicationStatus = (typeof MEDICATION_STATUSES)[number];
export const isMedicationStatus = (value: string): value is MedicationStatus =>
  (MEDICATION_STATUSES as readonly string[]).includes(value);

const optionalNumberString = z
  .string()
  .trim()
  .max(40)
  .refine((v) => v === "" || (!Number.isNaN(Number(v)) && Number.isFinite(Number(v))), {
    message: "validation.invalidType",
  });

export const hasConcept = (c: z.infer<typeof CodeableConceptSchema>): boolean =>
  Boolean(c.text.trim() || c.coding.some((item) => Boolean(item.code.trim() || item.display.trim())));

const RequiredCodeableConceptSchema = CodeableConceptSchema.refine(hasConcept, {
  message: "validation.required",
});

export const MedicationRatioSchema = z.object({
  numeratorValue: optionalNumberString,
  numeratorUnit: z.string().trim().max(40),
  denominatorValue: optionalNumberString,
  denominatorUnit: z.string().trim().max(40),
  // The code and code system of each unit (UCUM). The form does not show them: they are read and written back so an edit
  // does not strip them, and the form drops them when the unit is typed over.
  numeratorCode: z.string().trim().max(64),
  numeratorSystem: z.string().trim().max(200),
  denominatorCode: z.string().trim().max(64),
  denominatorSystem: z.string().trim().max(200),
});
export type MedicationRatioForm = z.infer<typeof MedicationRatioSchema>;

export const MedicationIngredientSchema = z
  .object({
    itemCodeableConcept: CodeableConceptSchema,
    itemReference: ReferenceSchema,
    isActive: z.boolean(),
    strengthNumeratorValue: optionalNumberString,
    strengthNumeratorUnit: z.string().trim().max(40),
    strengthDenominatorValue: optionalNumberString,
    strengthDenominatorUnit: z.string().trim().max(40),
    strengthNumeratorCode: z.string().trim().max(64),
    strengthNumeratorSystem: z.string().trim().max(200),
    strengthDenominatorCode: z.string().trim().max(64),
    strengthDenominatorSystem: z.string().trim().max(200),
  })
  .refine(
    (ing) => {
      const hasAnyField =
        Boolean(ing.strengthNumeratorValue) ||
        Boolean(ing.strengthNumeratorUnit) ||
        Boolean(ing.strengthDenominatorValue) ||
        Boolean(ing.strengthDenominatorUnit);
      const hasItem = hasConcept(ing.itemCodeableConcept) || Boolean(ing.itemReference.reference || ing.itemReference.display);
      return !hasAnyField || hasItem;
    },
    { message: "validation.required", path: ["itemCodeableConcept"] },
  );
export type MedicationIngredient = z.infer<typeof MedicationIngredientSchema>;

export const MedicationBatchSchema = z.object({
  lotNumber: z.string().trim().max(120),
  expirationDate: z.string().trim().max(40),
});

/**
 * The create and edit form, shared by the browser form and the server action. Covers FHIR R4 `Medication`.
 */
export const MedicationFormSchema = z.object({
  status: z.enum(["", ...MEDICATION_STATUSES]),
  code: RequiredCodeableConceptSchema,
  form: CodeableConceptSchema,
  manufacturer: ReferenceSchema,
  amount: MedicationRatioSchema,
  identifier: z.array(IdentifierSchema).max(20),
  ingredients: z.array(MedicationIngredientSchema).max(50),
  batch: MedicationBatchSchema,
});
export type TMedicationForm = z.infer<typeof MedicationFormSchema>;

export const MedicationUpdateSchema = MedicationFormSchema.extend({
  id: z.string().regex(/^[A-Za-z0-9\-.]{1,64}$/),
});
export type TMedicationUpdate = z.infer<typeof MedicationUpdateSchema>;

/** A FHIR R4 Medication (a drug product: what it is, its form, its ingredients) as the application sees it. */
export type Medication = TMedicationForm & {
  id: string;
  /** ISO timestamp of the last change on the FHIR server. */
  lastUpdated?: string;
};

/** One row of the Medications table: plain strings and counts the UI renders directly. */
export interface MedicationRow {
  id: string;
  name: string;
  status: string;
  form: string;
  manufacturer: string;
  ingredientCount: number;
  lastUpdated: string;
}

/** The URL query of the medications table. */
export const medicationsQueryConfig = {
  pageSizes: [10, 20, 50],
  sortableColumns: ["lastUpdated"],
  filterableColumns: ["status"],
  defaultSort: [{ id: "lastUpdated", desc: true }],
  maxSearchLength: 80,
} as const satisfies TableQueryConfig;

export const emptyMedicationRatio = (): MedicationRatioForm => ({
  numeratorValue: "",
  numeratorUnit: "",
  denominatorValue: "",
  denominatorUnit: "",
  numeratorCode: "",
  numeratorSystem: "",
  denominatorCode: "",
  denominatorSystem: "",
});

export const emptyMedicationIngredient = (): MedicationIngredient => ({
  itemCodeableConcept: emptyCodeableConcept(),
  itemReference: emptyReference(),
  isActive: true,
  strengthNumeratorValue: "",
  strengthNumeratorUnit: "",
  strengthDenominatorValue: "",
  strengthDenominatorUnit: "",
  strengthNumeratorCode: "",
  strengthNumeratorSystem: "",
  strengthDenominatorCode: "",
  strengthDenominatorSystem: "",
});

/** A new Medication: active by default, fresh arrays. */
export const emptyMedicationForm = (): TMedicationForm => ({
  status: "active",
  code: emptyCodeableConcept(),
  form: emptyCodeableConcept(),
  manufacturer: emptyReference(),
  amount: emptyMedicationRatio(),
  identifier: [],
  ingredients: [],
  batch: { lotNumber: "", expirationDate: "" },
});

export function medicationIngredientLabel(ingredient: MedicationIngredient): string {
  const { coding, text } = ingredient.itemCodeableConcept;
  const firstDisplay = coding.find((c) => c.display)?.display;
  const firstCode = coding.find((c) => c.code)?.code;
  return (
    text ||
    firstDisplay ||
    firstCode ||
    ingredient.itemReference.display ||
    ingredient.itemReference.reference ||
    ""
  );
}

export function medicationIngredientStrength(ingredient: MedicationIngredient): string {
  const num = ingredient.strengthNumeratorValue
    ? `${ingredient.strengthNumeratorValue}${ingredient.strengthNumeratorUnit ? ` ${ingredient.strengthNumeratorUnit}` : ""}`
    : "";
  const den = ingredient.strengthDenominatorValue
    ? `${ingredient.strengthDenominatorValue}${ingredient.strengthDenominatorUnit ? ` ${ingredient.strengthDenominatorUnit}` : ""}`
    : "";
  return num ? (den ? `${num} / ${den}` : num) : "";
}
