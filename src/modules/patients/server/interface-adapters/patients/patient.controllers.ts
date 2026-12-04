import "server-only";

import { getActor } from "@/modules/shared/server/auth/actor";
import type { Patient, TPatientForm, TPatientUpdate } from "../../../entities/patient";
import { patients } from "../../di/patients.container";
import { patientLabel } from "./patient.presenter";
import type { PatientOption } from "./patient.option";

/** Entry point for the create action: validated form in, `{ id, label }` out. */
export async function createPatientController(form: TPatientForm): Promise<{ id: string; label: string }> {
  const created = await patients("CreatePatient")(await getActor(), form);
  return { id: created.id, label: patientLabel(created) };
}

/** Entry point for the update action: the edited form (with the id) in, `{ id, label }` out. */
export async function updatePatientController({ id, ...form }: TPatientUpdate): Promise<{ id: string; label: string }> {
  const updated = await patients("UpdatePatient")(await getActor(), id, form);
  return { id: updated.id, label: patientLabel(updated) };
}

/** Entry point for the delete action. */
export async function deletePatientController(id: string): Promise<{ id: string }> {
  await patients("DeletePatient")(await getActor(), id);
  return { id };
}

/** Entry point for the edit page: one patient, in the shape the form edits. */
export async function getPatientController(id: string): Promise<Patient> {
  return patients("GetPatient")(await getActor(), id);
}

/** Entry point for the "patient" picker (search as you type). */
export async function searchPatientOptionsController(text: string): Promise<PatientOption[]> {
  return patients("SearchPatientOptions")(await getActor(), text);
}
