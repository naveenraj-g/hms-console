import type { Actor } from "@/modules/shared/entities/auth/actor";
import type { DependencyMode, DependencyReport } from "@/modules/shared/entities/hierarchy";
import type { OrganizationsService } from "../../domain/organizations.service";

/** What still depends on a organization: the records that stop it from being turned off (`deactivate`) or removed (`delete`). */
export const getOrganizationDependenciesUseCase =
  (service: OrganizationsService) =>
  (actor: Actor, id: string, mode: DependencyMode): Promise<DependencyReport> =>
    service.dependencies(actor, id, mode);

export type GetOrganizationDependencies = ReturnType<typeof getOrganizationDependenciesUseCase>;
