import type { Actor } from "@/modules/shared/entities/auth/actor";
import type { DependencyMode, DependencyReport } from "@/modules/shared/entities/hierarchy";
import type { ChargeItemDefinitionsService } from "../../domain/charge-item-definitions.service";

/** Says whether this price may be deleted: an active price is in use by billing, so it has to be retired first. */
export const getChargeItemDefinitionDependenciesUseCase =
  (service: ChargeItemDefinitionsService) =>
  (actor: Actor, id: string, mode: DependencyMode): Promise<DependencyReport> =>
    service.dependencies(actor, id, mode);

export type GetChargeItemDefinitionDependencies = ReturnType<typeof getChargeItemDefinitionDependenciesUseCase>;
