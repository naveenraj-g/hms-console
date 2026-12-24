import type { Actor } from "@/modules/shared/entities/auth/actor";
import type { ObservationDefinitionsService } from "../../domain/observation-definitions.service";

/** Deletes an observation definition by id. */
export const deleteObservationDefinitionUseCase =
  (service: ObservationDefinitionsService) =>
  (actor: Actor, id: string): Promise<void> =>
    service.delete(actor, id);

export type DeleteObservationDefinition = ReturnType<typeof deleteObservationDefinitionUseCase>;
