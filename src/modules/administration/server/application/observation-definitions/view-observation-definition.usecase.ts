import type { Actor } from "@/modules/shared/entities/auth/actor";
import type { ResourceView } from "@/modules/shared/server/fhir/resource-service";
import type { ObservationDefinition } from "../../../entities/observation-definition";
import type { ObservationDefinitionsService } from "../../domain/observation-definitions.service";

/** Fetches one observation definition and its raw FHIR JSON for quick view. */
export const viewObservationDefinitionUseCase =
  (service: ObservationDefinitionsService) =>
  (actor: Actor, id: string): Promise<ResourceView<ObservationDefinition>> =>
    service.view(actor, id);

export type ViewObservationDefinition = ReturnType<typeof viewObservationDefinitionUseCase>;
