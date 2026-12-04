import "server-only";

import { cache } from "react";
import type { ResourceView } from "@/modules/shared/server/fhir/resource-service";
import { getActor } from "@/modules/shared/server/auth/actor";
import type { Patient, TPatientForm, TPatientUpdate } from "../../../entities/patient";
import { patients } from "../../di";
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

/**
 * Entry point for the patient's pages: one patient, in the shape the form edits. Cached for the request, so the
 * layout (the header) and the page below it read the patient from the gateway once.
 */
export const getPatientController = cache(async (id: string): Promise<Patient> => patients("GetPatient")(await getActor(), id));

/** Entry point for the "patient" picker (search as you type). */
export async function searchPatientOptionsController(text: string): Promise<PatientOption[]> {
  return patients("SearchPatientOptions")(await getActor(), text);
}

/** Entry point for the quick-view drawer: one patient, and its FHIR JSON. */
export async function viewPatientController(id: string): Promise<ResourceView<Patient>> {
  return patients("ViewPatient")(await getActor(), id);
}
