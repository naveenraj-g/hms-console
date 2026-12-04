import type { Actor } from "@/modules/shared/entities/auth/actor";
import type { DependencyMode, DependencyReport } from "@/modules/shared/entities/hierarchy";
import type { LocationsService } from "../../domain/locations.service";

/** What still depends on a location: the records that stop it from being turned off (`deactivate`) or removed (`delete`). */
export const getLocationDependenciesUseCase =
  (service: LocationsService) =>
  (actor: Actor, id: string, mode: DependencyMode): Promise<DependencyReport> =>
    service.dependencies(actor, id, mode);

export type GetLocationDependencies = ReturnType<typeof getLocationDependenciesUseCase>;
