import "server-only";

import { getActor } from "@/modules/shared/server/auth/actor";
import type { TOrganizationUpdate } from "../../../entities/organization";
import { administration } from "../../di/administration.container";

/** Entry point for the update action: the edited form (with the id) in, `{ id, name }` out. */
export async function updateOrganizationController({ id, ...form }: TOrganizationUpdate): Promise<{ id: string; name: string }> {
  const actor = await getActor();
  const updated = await administration("UpdateOrganization")(actor, id, form);
  return { id: updated.id, name: updated.name };
}
