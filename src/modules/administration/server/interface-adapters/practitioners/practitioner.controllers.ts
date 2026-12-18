import "server-only";

import type { UserLink } from "@/modules/shared/entities/fhir";
import type { ResourceView } from "@/modules/shared/server/fhir/resource-service";
import { getActor } from "@/modules/shared/server/auth/actor";
import type { Practitioner, TPractitionerForm, TPractitionerUpdate } from "../../../entities/practitioner";
import { administration } from "../../di";
import type { MemberQuery, UserAccount } from "@/modules/shared/entities/accounts";
import { practitionerLabel } from "./practitioner.presenter";
import type { PractitionerOption } from "./practitioner.option";

/** Entry point for the create action: validated form in, `{ id, label }` out. */
export async function createPractitionerController(form: TPractitionerForm): Promise<{ id: string; label: string }> {
  const created = await administration("CreatePractitioner")(await getActor(), form);
  return { id: created.id, label: practitionerLabel(created) };
}

/** Entry point for the update action: the edited form (with the id) in, `{ id, label }` out. */
export async function updatePractitionerController({ id, ...form }: TPractitionerUpdate): Promise<{ id: string; label: string }> {
  const updated = await administration("UpdatePractitioner")(await getActor(), id, form);
  return { id: updated.id, label: practitionerLabel(updated) };
}

/** Entry point for the delete action. */
export async function deletePractitionerController(id: string): Promise<{ id: string }> {
  await administration("DeletePractitioner")(await getActor(), id);
  return { id };
}

/** Entry point for the edit page: one practitioner, in the shape the form edits. */
export async function getPractitionerController(id: string): Promise<Practitioner> {
  return administration("GetPractitioner")(await getActor(), id);
}

/** Entry point for the "practitioner" picker (search as you type). */
export async function searchPractitionerOptionsController(text: string): Promise<PractitionerOption[]> {
  return administration("SearchPractitionerOptions")(await getActor(), text);
}

/** Entry point for the quick-view drawer: one practitioner, and its FHIR JSON. */
export async function viewPractitionerController(id: string): Promise<ResourceView<Practitioner>> {
  return administration("ViewPractitioner")(await getActor(), id);
}

/** Which user is linked to a practitioner. */
export async function getPractitionerUserLinkController(id: string): Promise<UserLink> {
  return administration("GetPractitionerUserLink")(await getActor(), id);
}

/** Links a user to a practitioner. */
export async function linkPractitionerUserController(id: string, userId: string): Promise<UserLink> {
  return administration("LinkPractitionerUser")(await getActor(), id, userId);
}

/** Clears the user link of a practitioner. */
export async function unlinkPractitionerUserController(id: string): Promise<{ id: string }> {
  await administration("UnlinkPractitionerUser")(await getActor(), id);
  return { id };
}

/** Entry point for the "create from FHIR JSON" action: the pasted text in, `{ id }` out. */
export async function createPractitionerFromJsonController(json: string): Promise<{ id: string }> {
  const created = await administration("CreatePractitionerFromJson")(await getActor(), json);
  return { id: created.id };
}

/** Who is linked to a practitioner and who could be, for the dialog. */
export async function getPractitionerAccountController(id: string, query: MemberQuery): Promise<UserAccount> {
  return administration("GetPractitionerAccount")(await getActor(), id, query);
}
