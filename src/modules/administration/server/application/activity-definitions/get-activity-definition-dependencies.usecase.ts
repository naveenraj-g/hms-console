import type { Actor } from "@/modules/shared/entities/auth/actor";
import type { DependencyMode, DependencyReport } from "@/modules/shared/entities/hierarchy";
import type { ActivityDefinitionsService } from "../../domain/activity-definitions.service";

/** Lists what still depends on this test: the price definitions (ChargeItemDefinition) that point at it. */
export const getActivityDefinitionDependenciesUseCase =
  (service: ActivityDefinitionsService) =>
  (actor: Actor, id: string, mode: DependencyMode): Promise<DependencyReport> =>
    service.dependencies(actor, id, mode);

export type GetActivityDefinitionDependencies = ReturnType<typeof getActivityDefinitionDependenciesUseCase>;
