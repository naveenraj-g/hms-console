import type { Actor } from "@/modules/shared/entities/auth/actor";
import type { PlanDefinition } from "../../../entities/plan-definition";
import type { PlanDefinitionsService } from "../../domain/plan-definitions.service";

/** Fetches one plan definition by id for editing. */
export const getPlanDefinitionUseCase =
  (service: PlanDefinitionsService) =>
  (actor: Actor, id: string): Promise<PlanDefinition> =>
    service.get(actor, id);

export type GetPlanDefinition = ReturnType<typeof getPlanDefinitionUseCase>;
