import "server-only";

import type { ResourceView } from "@/modules/shared/server/fhir/resource-service";
import { getActor } from "@/modules/shared/server/auth/actor";
import type { PractitionerRole, TPractitionerRoleForm, TPractitionerRoleUpdate } from "../../../entities/practitioner-role";
import { administration } from "../../di";
import type { PractitionerRoleOption } from "./practitioner-role.option";
import { practitionerRoleLabel } from "./practitioner-role.presenter";

/** Entry point for the "practitioner role" picker (search as you type). */
export async function searchPractitionerRoleOptionsController(text: string): Promise<PractitionerRoleOption[]> {
  return administration("SearchPractitionerRoleOptions")(await getActor(), text);
}

/** Entry point for the create action: validated form in, `{ id, label }` out. */
export async function createPractitionerRoleController(form: TPractitionerRoleForm): Promise<{ id: string; label: string }> {
  const created = await administration("CreatePractitionerRole")(await getActor(), form);
  return { id: created.id, label: practitionerRoleLabel(created) };
}

/** Entry point for the update action: the edited form (with the id) in, `{ id, label }` out. */
export async function updatePractitionerRoleController({ id, ...form }: TPractitionerRoleUpdate): Promise<{ id: string; label: string }> {
  const updated = await administration("UpdatePractitionerRole")(await getActor(), id, form);
  return { id: updated.id, label: practitionerRoleLabel(updated) };
}

/** Entry point for the delete action. */
export async function deletePractitionerRoleController(id: string): Promise<{ id: string }> {
  await administration("DeletePractitionerRole")(await getActor(), id);
  return { id };
}

/** Entry point for the edit page: one practitionerRole, in the shape the form edits. */
export async function getPractitionerRoleController(id: string): Promise<PractitionerRole> {
  return administration("GetPractitionerRole")(await getActor(), id);
}

/** Entry point for the quick-view drawer: one practitioner role, and its FHIR JSON. */
export async function viewPractitionerRoleController(id: string): Promise<ResourceView<PractitionerRole>> {
  return administration("ViewPractitionerRole")(await getActor(), id);
}

/** Entry point for the "create from FHIR JSON" action: the pasted text in, `{ id }` out. */
export async function createPractitionerRoleFromJsonController(json: string): Promise<{ id: string }> {
  const created = await administration("CreatePractitionerRoleFromJson")(await getActor(), json);
  return { id: created.id };
}
