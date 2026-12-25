import type { Actor } from "@/modules/shared/entities/auth/actor";
import type { DependencyMode, DependencyReport } from "@/modules/shared/entities/hierarchy";
import type { SpecimenDefinitionsService } from "../../domain/specimen-definitions.service";

/** Lists the tests (ActivityDefinitions) that still reference this specimen definition. */
export const getSpecimenDefinitionDependenciesUseCase =
  (service: SpecimenDefinitionsService) =>
  (actor: Actor, id: string, mode: DependencyMode): Promise<DependencyReport> =>
    service.dependencies(actor, id, mode);

export type GetSpecimenDefinitionDependencies = ReturnType<typeof getSpecimenDefinitionDependenciesUseCase>;

