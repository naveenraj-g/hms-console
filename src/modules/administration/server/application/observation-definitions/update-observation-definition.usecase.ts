import type { Actor } from "@/modules/shared/entities/auth/actor";
import type { ObservationDefinition } from "../../../entities/observation-definition";
import type {
  ObservationDefinitionCommand,
  ObservationDefinitionsService,
} from "../../domain/observation-definitions.service";
import { normaliseObservationDefinition } from "./normalise-observation-definition";

/** Updates an observation definition (normalised first). */
export const updateObservationDefinitionUseCase =
  (service: ObservationDefinitionsService) =>
  (actor: Actor, id: string, command: ObservationDefinitionCommand): Promise<ObservationDefinition> =>
    service.update(actor, id, normaliseObservationDefinition(command));

export type UpdateObservationDefinition = ReturnType<typeof updateObservationDefinitionUseCase>;
