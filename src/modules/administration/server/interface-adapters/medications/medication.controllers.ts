import "server-only";

import type { ResourceView } from "@/modules/shared/server/fhir/resource-service";
import { getActor } from "@/modules/shared/server/auth/actor";
import type { Medication, TMedicationForm, TMedicationUpdate } from "../../../entities/medication";
import { administration } from "../../di";
import type { MedicationOption } from "./medication.option";
import { medicationName } from "./medication.presenter";

/** Entry point for the "medication" picker (search as you type). */
export async function searchMedicationOptionsController(text: string): Promise<MedicationOption[]> {
  return administration("SearchMedicationOptions")(await getActor(), text);
}

/** Entry point for the edit page. */
export async function getMedicationController(id: string): Promise<Medication> {
  return administration("GetMedication")(await getActor(), id);
}

/** Entry point for the quick-view drawer: one medication, and its FHIR JSON. */
export async function viewMedicationController(id: string): Promise<ResourceView<Medication>> {
  return administration("ViewMedication")(await getActor(), id);
}

export async function createMedicationController(
  input: TMedicationForm,
): Promise<{ id: string; name: string }> {
  const created = await administration("CreateMedication")(await getActor(), input);
  return { id: created.id, name: medicationName(created) };
}

/** Entry point for the "create from FHIR JSON" action: the pasted text in, `{ id, name }` out. */
export async function createMedicationFromJsonController(json: string): Promise<{ id: string; name: string }> {
  const created = await administration("CreateMedicationFromJson")(await getActor(), json);
  return { id: created.id, name: medicationName(created) };
}

export async function updateMedicationController(
  input: TMedicationUpdate,
): Promise<{ id: string; name: string }> {
  const { id, ...command } = input;
  const updated = await administration("UpdateMedication")(await getActor(), id, command);
  return { id: updated.id, name: medicationName(updated) };
}

export async function deleteMedicationController(id: string): Promise<void> {
  await administration("DeleteMedication")(await getActor(), id);
}
