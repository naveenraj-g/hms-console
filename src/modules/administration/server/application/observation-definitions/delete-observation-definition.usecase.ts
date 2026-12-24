import type { Actor } from "@/modules/shared/entities/auth/actor";
import { assertNoDependencies } from "@/modules/shared/server/fhir/dependencies";
import type { ObservationDefinitionsService } from "../../domain/observation-definitions.service";

/** Deletes an observation definition by id, unless a test still asks for its result (HAS_DEPENDENCIES). */
export const deleteObservationDefinitionUseCase =
  (service: ObservationDefinitionsService) =>
  async (actor: Actor, id: string): Promise<void> => {
    await assertNoDependencies(service, actor, id, "delete");
    await service.delete(actor, id);
  };

export type DeleteObservationDefinition = ReturnType<typeof deleteObservationDefinitionUseCase>;
