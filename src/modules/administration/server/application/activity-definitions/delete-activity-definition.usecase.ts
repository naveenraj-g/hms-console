import type { Actor } from "@/modules/shared/entities/auth/actor";
import { assertNoDependencies } from "@/modules/shared/server/fhir/dependencies";
import type { ActivityDefinitionsService } from "../../domain/activity-definitions.service";

/** Deletes an activity definition by id; refused while a price definition (ChargeItemDefinition) still points at it. */
export const deleteActivityDefinitionUseCase =
  (service: ActivityDefinitionsService) =>
  async (actor: Actor, id: string): Promise<void> => {
    await assertNoDependencies(service, actor, id, "delete");
    return service.delete(actor, id);
  };

export type DeleteActivityDefinition = ReturnType<typeof deleteActivityDefinitionUseCase>;
