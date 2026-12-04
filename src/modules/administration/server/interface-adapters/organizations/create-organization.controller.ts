import "server-only";

import { getActor } from "@/modules/shared/server/auth/actor";
import type { TOrganizationForm } from "../../../entities/organization";
import { administration } from "../../di";

/** Entry point for the create action: validated form in, `{ id, name }` of the new organization out. */
export async function createOrganizationController(form: TOrganizationForm): Promise<{ id: string; name: string }> {
  const actor = await getActor();
  const created = await administration("CreateOrganization")(actor, form);
  return { id: created.id, name: created.name };
}

/** Entry point for the "create from FHIR JSON" action: the pasted text in, `{ id, name }` out. */
export async function createOrganizationFromJsonController(json: string): Promise<{ id: string; name: string }> {
  const actor = await getActor();
  const created = await administration("CreateOrganizationFromJson")(actor, json);
  return { id: created.id, name: created.name };
}
