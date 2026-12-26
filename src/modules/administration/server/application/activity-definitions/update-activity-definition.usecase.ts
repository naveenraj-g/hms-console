import type { Actor } from "@/modules/shared/entities/auth/actor";
import type { ActivityDefinition } from "../../../entities/activity-definition";
import type { ActivityDefinitionCommand, ActivityDefinitionsService } from "../../domain/activity-definitions.service";
import { normaliseActivityDefinition } from "./normalise-activity-definition";

/** Updates an activity definition (normalised first). */
export const updateActivityDefinitionUseCase =
  (service: ActivityDefinitionsService) =>
  (actor: Actor, id: string, command: ActivityDefinitionCommand): Promise<ActivityDefinition> =>
    service.update(actor, id, normaliseActivityDefinition(command));

export type UpdateActivityDefinition = ReturnType<typeof updateActivityDefinitionUseCase>;
