import type { CodeableConcept, Identifier, Reference } from "@/modules/shared/entities/fhir";
import type { TableQueryConfig } from "@/modules/shared/entities/table/search-params";

/**
 * A FHIR R4 Medication (a drug product: what it is, its form, its ingredients) as the application sees it.
 * Read-only for now: the list and quick view exist, the create and edit forms are still to be built
 * (copy the specimen definitions: `entities`, `actions`, `client/<resource>/forms`).
 */
export interface Medication {
  id: string;
  /** ISO timestamp of the last change on the FHIR server. */
  lastUpdated?: string;
  /** FHIR `active | inactive | entered-in-error`, or empty. */
  status: string;
  /** What the product is (RxNorm, SNOMED CT or the clinic's own code), or the text alone. */
  code: CodeableConcept;
  /** Tablet, capsule, syrup... */
  form: CodeableConcept;
  manufacturer: Reference;
  identifier: Identifier[];
  ingredients: MedicationIngredient[];
  batch: { lotNumber: string; expirationDate: string };
}

export interface MedicationIngredient {
  item: string;
  isActive: boolean;
  /** For example "500 mg per 1 tablet", or empty. */
  strength: string;
}

export const MEDICATION_STATUSES = ["active", "inactive", "entered-in-error"] as const;
export type MedicationStatus = (typeof MEDICATION_STATUSES)[number];
export const isMedicationStatus = (value: string): value is MedicationStatus =>
  (MEDICATION_STATUSES as readonly string[]).includes(value);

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
  filterableColumns: [],
  defaultSort: [{ id: "lastUpdated", desc: true }],
  maxSearchLength: 80,
} as const satisfies TableQueryConfig;
