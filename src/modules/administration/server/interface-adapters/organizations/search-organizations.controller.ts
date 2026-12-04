import "server-only";

import { getActor } from "@/modules/shared/server/auth/actor";
import { administration } from "../../di";
import type { OrganizationOption } from "../../application/organizations";

export type { OrganizationOption };

/**
 * Entry point for the "part of" picker (search as you type): the first active matches by name, as links. With
 * `excludeId` (the record being edited) it leaves out that record and everything inside it.
 */
export async function searchOrganizationOptionsController(search: string, limit = 20, excludeId?: string): Promise<OrganizationOption[]> {
  return administration("SearchOrganizationParents")(await getActor(), { search, limit, excludeId });
}
