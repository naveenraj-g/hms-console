import type { Actor } from "@/modules/shared/entities/auth/actor";
import { parseFhirResourceJson } from "@/modules/shared/server/fhir/json-import";
import type { ChargeItemDefinition } from "../../../entities/charge-item-definition";
import type { ChargeItemDefinitionsService } from "../../domain/charge-item-definitions.service";

/** Parses pasted FHIR JSON as a ChargeItemDefinition and creates it on the server. */
export const createChargeItemDefinitionFromJsonUseCase =
  (service: ChargeItemDefinitionsService) =>
  (actor: Actor, json: string): Promise<ChargeItemDefinition> =>
    service.createFromFhir(actor, parseFhirResourceJson(json, "ChargeItemDefinition"));

export type CreateChargeItemDefinitionFromJson = ReturnType<typeof createChargeItemDefinitionFromJsonUseCase>;

