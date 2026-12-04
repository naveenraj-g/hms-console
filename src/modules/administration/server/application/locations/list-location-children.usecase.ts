import type { Actor } from "@/modules/shared/entities/auth/actor";
import type { HierarchyPage } from "@/modules/shared/entities/hierarchy";
import type { LocationTreeNode } from "../../../entities/location";
import type { LocationsService } from "../../domain/locations.service";

/** The locations directly inside `parentId` (the top-level ones when null), one page; `offset` is kept to a whole number from 0. */
export const listLocationChildrenUseCase =
  (service: LocationsService) =>
  (actor: Actor, parentId: string | null, offset: number): Promise<HierarchyPage<LocationTreeNode>> =>
    service.listChildren(actor, parentId, Math.max(0, Math.floor(offset)));

export type ListLocationChildren = ReturnType<typeof listLocationChildrenUseCase>;
