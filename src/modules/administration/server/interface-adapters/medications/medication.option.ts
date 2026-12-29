import type { Medication } from "../../../entities/medication";
import { medicationName } from "./medication.presenter";

/** A Medication as offered in a picker. */
export interface MedicationOption {
  /** FHIR reference, "Medication/123". */
  reference: string;
  name: string;
}

export const toMedicationOption = (medication: Medication): MedicationOption => ({
  reference: `Medication/${medication.id}`,
  name: medicationName(medication),
});
