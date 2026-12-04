import type { Actor } from "@/modules/shared/entities/auth/actor";
import type { HierarchyPage } from "@/modules/shared/entities/hierarchy";
import type { OrganizationTreeNode } from "../../../entities/organization";
import type { OrganizationsService } from "../../domain/organizations.service";

/** The organizations directly inside `parentId` (the top-level ones when null), one page; `offset` is kept to a whole number from 0. */
export const listOrganizationChildrenUseCase =
  (service: OrganizationsService) =>
  (actor: Actor, parentId: string | null, offset: number): Promise<HierarchyPage<OrganizationTreeNode>> =>
    service.listChildren(actor, parentId, Math.max(0, Math.floor(offset)));

export type ListOrganizationChildren = ReturnType<typeof listOrganizationChildrenUseCase>;
