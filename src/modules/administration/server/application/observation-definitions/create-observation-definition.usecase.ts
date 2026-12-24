import type { Actor } from "@/modules/shared/entities/auth/actor";
import type { ObservationDefinition } from "../../../entities/observation-definition";
import type {
  ObservationDefinitionCommand,
  ObservationDefinitionsService,
} from "../../domain/observation-definitions.service";
import { normaliseObservationDefinition } from "./normalise-observation-definition";

/** Creates an observation definition (normalised first). */
export const createObservationDefinitionUseCase =
  (service: ObservationDefinitionsService) =>
  (actor: Actor, command: ObservationDefinitionCommand): Promise<ObservationDefinition> =>
    service.create(actor, normaliseObservationDefinition(command));

export type CreateObservationDefinition = ReturnType<typeof createObservationDefinitionUseCase>;
