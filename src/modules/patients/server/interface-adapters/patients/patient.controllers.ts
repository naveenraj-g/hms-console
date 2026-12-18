import "server-only";

import { cache } from "react";
import type { MemberQuery, UserAccount } from "@/modules/shared/entities/accounts";
import type { UserLink } from "@/modules/shared/entities/fhir";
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

/** Entry point for self-registration: the patient is created and linked to the calling user. */
export async function createMyPatientController(form: TPatientForm): Promise<{ id: string; label: string }> {
  const created = await patients("CreateMyPatient")(await getActor(), form);
  return { id: created.id, label: patientLabel(created) };
}

/** The "Link user account" dialog: the linked user and the people to choose from. */
export async function getPatientAccountController(id: string, query: MemberQuery): Promise<UserAccount> {
  return patients("GetPatientAccount")(await getActor(), id, query);
}

/** Which user is linked to a patient. */
export async function getPatientUserLinkController(id: string): Promise<UserLink> {
  return patients("GetPatientUserLink")(await getActor(), id);
}

/** Links a user to a patient. */
export async function linkPatientUserController(id: string, userId: string): Promise<UserLink> {
  return patients("LinkPatientUser")(await getActor(), id, userId);
}

/** Clears the user link of a patient. */
export async function unlinkPatientUserController(id: string): Promise<{ id: string }> {
  await patients("UnlinkPatientUser")(await getActor(), id);
  return { id };
}

/** Entry point for the "create from FHIR JSON" action: the pasted text in, `{ id }` out. */
export async function createPatientFromJsonController(json: string): Promise<{ id: string }> {
  const created = await patients("CreatePatientFromJson")(await getActor(), json);
  return { id: created.id };
}
