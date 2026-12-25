import type { Actor } from "@/modules/shared/entities/auth/actor";
import type { ActivityDefinitionsService } from "../../domain/activity-definitions.service";

/** Deletes an activity definition by id. */
export const deleteActivityDefinitionUseCase =
  (service: ActivityDefinitionsService) =>
  (actor: Actor, id: string): Promise<void> =>
    service.delete(actor, id);

export type DeleteActivityDefinition = ReturnType<typeof deleteActivityDefinitionUseCase>;
