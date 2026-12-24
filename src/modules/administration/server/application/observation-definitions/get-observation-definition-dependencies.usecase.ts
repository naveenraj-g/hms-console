import type { Actor } from "@/modules/shared/entities/auth/actor";
import type { DependencyMode, DependencyReport } from "@/modules/shared/entities/hierarchy";
import type { ObservationDefinitionsService } from "../../domain/observation-definitions.service";

/** What still depends on an observation definition: the tests that ask for its result. */
export const getObservationDefinitionDependenciesUseCase =
  (service: ObservationDefinitionsService) =>
  (actor: Actor, id: string, mode: DependencyMode): Promise<DependencyReport> =>
    service.dependencies(actor, id, mode);

export type GetObservationDefinitionDependencies = ReturnType<typeof getObservationDefinitionDependenciesUseCase>;
