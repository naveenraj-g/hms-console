import type { Actor } from "@/modules/shared/entities/auth/actor";
import type { PlanDefinitionsService } from "../../domain/plan-definitions.service";

/** Deletes a plan definition by id. */
export const deletePlanDefinitionUseCase =
  (service: PlanDefinitionsService) =>
  (actor: Actor, id: string): Promise<void> =>
    service.delete(actor, id);

export type DeletePlanDefinition = ReturnType<typeof deletePlanDefinitionUseCase>;
