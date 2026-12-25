import type { Actor } from "@/modules/shared/entities/auth/actor";
import type { ActivityDefinition } from "../../../entities/activity-definition";
import type { ActivityDefinitionsService } from "../../domain/activity-definitions.service";

/** Fetches one activity definition by id for editing. */
export const getActivityDefinitionUseCase =
  (service: ActivityDefinitionsService) =>
  (actor: Actor, id: string): Promise<ActivityDefinition> =>
    service.get(actor, id);

export type GetActivityDefinition = ReturnType<typeof getActivityDefinitionUseCase>;
