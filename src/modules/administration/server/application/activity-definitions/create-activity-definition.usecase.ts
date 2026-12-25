import type { Actor } from "@/modules/shared/entities/auth/actor";
import type { ActivityDefinition } from "../../../entities/activity-definition";
import type { ActivityDefinitionCommand, ActivityDefinitionsService } from "../../domain/activity-definitions.service";
import { normaliseActivityDefinition } from "./normalise-activity-definition";

/** Creates an activity definition (normalised first). */
export const createActivityDefinitionUseCase =
  (service: ActivityDefinitionsService) =>
  (actor: Actor, command: ActivityDefinitionCommand): Promise<ActivityDefinition> =>
    service.create(actor, normaliseActivityDefinition(command));

export type CreateActivityDefinition = ReturnType<typeof createActivityDefinitionUseCase>;
