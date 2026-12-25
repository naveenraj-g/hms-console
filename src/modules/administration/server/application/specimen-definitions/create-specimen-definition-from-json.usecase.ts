import type { Actor } from "@/modules/shared/entities/auth/actor";
import { parseFhirResourceJson } from "@/modules/shared/server/fhir/json-import";
import type { SpecimenDefinition } from "../../../entities/specimen-definition";
import type { SpecimenDefinitionsService } from "../../domain/specimen-definitions.service";

/** Parses pasted FHIR JSON as a SpecimenDefinition and creates it on the server. */
export const createSpecimenDefinitionFromJsonUseCase =
  (service: SpecimenDefinitionsService) =>
  (actor: Actor, json: string): Promise<SpecimenDefinition> =>
    service.createFromFhir(actor, parseFhirResourceJson(json, "SpecimenDefinition"));

export type CreateSpecimenDefinitionFromJson = ReturnType<typeof createSpecimenDefinitionFromJsonUseCase>;

