import "server-only";

import { getActor } from "@/modules/shared/server/auth/actor";
import type { HierarchyPage } from "@/modules/shared/entities/hierarchy";
import type { OrganizationTreeNode } from "../../../entities/organization";
import { administration } from "../../di";

/** Entry point for the tree: one page of the organizations directly inside `parentId` (the top-level ones when null). */
export async function listOrganizationChildrenController(parentId: string | null, offset: number): Promise<HierarchyPage<OrganizationTreeNode>> {
  return administration("ListOrganizationChildren")(await getActor(), parentId, offset);
}
