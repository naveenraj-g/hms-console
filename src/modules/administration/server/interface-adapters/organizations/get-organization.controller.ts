import "server-only";

import { getActor } from "@/modules/shared/server/auth/actor";
import type { Organization } from "../../../entities/organization";
import { administration } from "../../di/administration.container";

/** Entry point for the edit page: one organization, in the shape the form edits. */
export async function getOrganizationController(id: string): Promise<Organization> {
  const actor = await getActor();
  return administration("GetOrganization")(actor, id);
}
