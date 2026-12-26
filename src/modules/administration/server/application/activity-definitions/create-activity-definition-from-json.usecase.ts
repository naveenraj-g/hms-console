import type { Actor } from "@/modules/shared/entities/auth/actor";
import { parseFhirResourceJson } from "@/modules/shared/server/fhir/json-import";
import type { ActivityDefinition } from "../../../entities/activity-definition";
import type { ActivityDefinitionsService } from "../../domain/activity-definitions.service";

/** Parses pasted FHIR JSON as an ActivityDefinition and creates it on the server. */
export const createActivityDefinitionFromJsonUseCase =
  (service: ActivityDefinitionsService) =>
  (actor: Actor, json: string): Promise<ActivityDefinition> =>
    service.createFromFhir(actor, parseFhirResourceJson(json, "ActivityDefinition"));

export type CreateActivityDefinitionFromJson = ReturnType<typeof createActivityDefinitionFromJsonUseCase>;
