import type { Actor } from "@/modules/shared/entities/auth/actor";
import type { HierarchyContext } from "@/modules/shared/entities/hierarchy";
import type { Location, LocationTreeNode } from "../../../entities/location";
import type { LocationsService } from "../../domain/locations.service";

/** One location with its FHIR JSON, its chain of parents and what is directly inside it, from one request (NOT_FOUND when it does not exist). */
export const getLocationContextUseCase =
  (service: LocationsService) =>
  (actor: Actor, id: string): Promise<HierarchyContext<Location, LocationTreeNode>> =>
    service.getContext(actor, id);

export type GetLocationContext = ReturnType<typeof getLocationContextUseCase>;
