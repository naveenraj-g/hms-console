import type { Actor } from "@/modules/shared/entities/auth/actor";
import type { PlanDefinition } from "../../../entities/plan-definition";
import type { PlanDefinitionCommand, PlanDefinitionsService } from "../../domain/plan-definitions.service";
import { normalisePlanDefinition } from "./normalise-plan-definition";

/** Updates a plan definition (normalised first). */
export const updatePlanDefinitionUseCase =
  (service: PlanDefinitionsService) =>
  (actor: Actor, id: string, command: PlanDefinitionCommand): Promise<PlanDefinition> =>
    service.update(actor, id, normalisePlanDefinition(command));

export type UpdatePlanDefinition = ReturnType<typeof updatePlanDefinitionUseCase>;
