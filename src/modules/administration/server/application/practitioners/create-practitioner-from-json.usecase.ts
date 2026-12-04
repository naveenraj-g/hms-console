import type { Actor } from "@/modules/shared/entities/auth/actor";
import { parseFhirResourceJson } from "@/modules/shared/server/fhir/json-import";
import type { Practitioner } from "../../../entities/practitioner";
import type { PractitionersService } from "../../domain/practitioners.service";

/**
 * Creates a Practitioner from a pasted FHIR R4 resource (see `parseFhirResourceJson` for what is checked and dropped
 * first). The FHIR server validates the rest.
 */
export const createPractitionerFromJsonUseCase =
  (service: PractitionersService) =>
  (actor: Actor, json: string): Promise<Practitioner> =>
    service.createFromFhir(actor, parseFhirResourceJson(json, "Practitioner"));

export type CreatePractitionerFromJson = ReturnType<typeof createPractitionerFromJsonUseCase>;
