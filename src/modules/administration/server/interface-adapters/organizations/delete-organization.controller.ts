import "server-only";

import { getActor } from "@/modules/shared/server/auth/actor";
import { administration } from "../../di/administration.container";

/** Entry point for the delete action. */
export async function deleteOrganizationController(id: string): Promise<{ id: string }> {
  const actor = await getActor();
  await administration("DeleteOrganization")(actor, id);
  return { id };
}
