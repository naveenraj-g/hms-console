import { medicationIngredientLabel, type Medication, type MedicationRow } from "../../../entities/medication";

/** The name of a medication: its own text or code name, else the first ingredient, else the id. */
export const medicationName = (item: Medication) =>
  item.code.text ||
  item.code.coding[0]?.display ||
  item.code.coding[0]?.code ||
  (item.ingredients[0] ? medicationIngredientLabel(item.ingredients[0]) : "") ||
  item.id;

/** A Medication as a table row: plain strings and counts the UI renders directly. */
export function toMedicationRow(item: Medication): MedicationRow {
  return {
    id: item.id,
    name: medicationName(item),
    status: item.status,
    form: item.form.text || item.form.coding[0]?.display || item.form.coding[0]?.code || "",
    manufacturer: item.manufacturer.display || item.manufacturer.reference,
    ingredientCount: item.ingredients.length,
    lastUpdated: item.lastUpdated ?? "",
  };
}
