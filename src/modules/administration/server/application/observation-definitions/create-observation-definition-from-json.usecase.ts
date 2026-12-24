import type { Actor } from "@/modules/shared/entities/auth/actor";
import { parseFhirResourceJson } from "@/modules/shared/server/fhir/json-import";
import type { ObservationDefinition } from "../../../entities/observation-definition";
import type { ObservationDefinitionsService } from "../../domain/observation-definitions.service";

/** Parses pasted FHIR JSON as an ObservationDefinition and creates it on the server. */
export const createObservationDefinitionFromJsonUseCase =
  (service: ObservationDefinitionsService) =>
  (actor: Actor, json: string): Promise<ObservationDefinition> =>
    service.createFromFhir(actor, parseFhirResourceJson(json, "ObservationDefinition"));

export type CreateObservationDefinitionFromJson = ReturnType<typeof createObservationDefinitionFromJsonUseCase>;
