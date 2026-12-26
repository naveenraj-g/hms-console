import type { Actor } from "@/modules/shared/entities/auth/actor";
import type { PlanDefinition } from "../../../entities/plan-definition";
import type { PlanDefinitionCommand, PlanDefinitionsService } from "../../domain/plan-definitions.service";
import { normalisePlanDefinition } from "./normalise-plan-definition";

/** Creates a plan definition (normalised first). */
export const createPlanDefinitionUseCase =
  (service: PlanDefinitionsService) =>
  (actor: Actor, command: PlanDefinitionCommand): Promise<PlanDefinition> =>
    service.create(actor, normalisePlanDefinition(command));

export type CreatePlanDefinition = ReturnType<typeof createPlanDefinitionUseCase>;
