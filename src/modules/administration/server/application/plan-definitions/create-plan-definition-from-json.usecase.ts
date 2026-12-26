import type { Actor } from "@/modules/shared/entities/auth/actor";
import { parseFhirResourceJson } from "@/modules/shared/server/fhir/json-import";
import type { PlanDefinition } from "../../../entities/plan-definition";
import type { PlanDefinitionsService } from "../../domain/plan-definitions.service";

/** Parses pasted FHIR JSON as a PlanDefinition and creates it on the server. */
export const createPlanDefinitionFromJsonUseCase =
  (service: PlanDefinitionsService) =>
  (actor: Actor, json: string): Promise<PlanDefinition> =>
    service.createFromFhir(actor, parseFhirResourceJson(json, "PlanDefinition"));

export type CreatePlanDefinitionFromJson = ReturnType<typeof createPlanDefinitionFromJsonUseCase>;
