import type { CodeableConcept, Reference } from "@/modules/shared/entities/fhir";
import type { MedicationCommand } from "../../domain/medications.service";

const hasConcept = (c: CodeableConcept): boolean =>
  Boolean(c.text.trim() || c.coding.some((item) => Boolean(item.code || item.display || item.system)));

const hasRef = (r: Reference): boolean => Boolean(r.reference.trim() || r.display.trim());

/** Trims text and drops empty ingredients before sending to the gateway. */
export function normaliseMedication(command: MedicationCommand): MedicationCommand {
  return {
    ...command,
    manufacturer: {
      reference: command.manufacturer.reference.trim(),
      display: command.manufacturer.display.trim(),
    },
    amount: {
      numeratorValue: command.amount.numeratorValue.trim(),
      numeratorUnit: command.amount.numeratorUnit.trim(),
      denominatorValue: command.amount.denominatorValue.trim(),
      denominatorUnit: command.amount.denominatorUnit.trim(),
    },
    batch: {
      lotNumber: command.batch.lotNumber.trim(),
      expirationDate: command.batch.expirationDate.trim(),
    },
    ingredients: command.ingredients
      .map((ing) => ({
        ...ing,
        itemReference: {
          reference: ing.itemReference.reference.trim(),
          display: ing.itemReference.display.trim(),
        },
        strengthNumeratorValue: ing.strengthNumeratorValue.trim(),
        strengthNumeratorUnit: ing.strengthNumeratorUnit.trim(),
        strengthDenominatorValue: ing.strengthDenominatorValue.trim(),
        strengthDenominatorUnit: ing.strengthDenominatorUnit.trim(),
      }))
      .filter((ing) =>
        Boolean(
          hasConcept(ing.itemCodeableConcept) ||
            hasRef(ing.itemReference) ||
            ing.strengthNumeratorValue ||
            ing.strengthNumeratorUnit ||
            ing.strengthDenominatorValue ||
            ing.strengthDenominatorUnit,
        ),
      ),
  };
}
