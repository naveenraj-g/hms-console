import type { Actor } from "@/modules/shared/entities/auth/actor";
import type { ObservationDefinition } from "../../../entities/observation-definition";
import type { ObservationDefinitionsService } from "../../domain/observation-definitions.service";

/** Fetches one observation definition by id for editing. */
export const getObservationDefinitionUseCase =
  (service: ObservationDefinitionsService) =>
  (actor: Actor, id: string): Promise<ObservationDefinition> =>
    service.get(actor, id);

export type GetObservationDefinition = ReturnType<typeof getObservationDefinitionUseCase>;
