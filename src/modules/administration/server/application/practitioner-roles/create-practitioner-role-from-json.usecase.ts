import type { Actor } from "@/modules/shared/entities/auth/actor";
import { parseFhirResourceJson } from "@/modules/shared/server/fhir/json-import";
import type { PractitionerRole } from "../../../entities/practitioner-role";
import type { PractitionerRolesService } from "../../domain/practitioner-roles.service";

/**
 * Creates a PractitionerRole from a pasted FHIR R4 resource (see `parseFhirResourceJson` for what is checked and dropped
 * first). The FHIR server validates the rest.
 */
export const createPractitionerRoleFromJsonUseCase =
  (service: PractitionerRolesService) =>
  (actor: Actor, json: string): Promise<PractitionerRole> =>
    service.createFromFhir(actor, parseFhirResourceJson(json, "PractitionerRole"));

export type CreatePractitionerRoleFromJson = ReturnType<typeof createPractitionerRoleFromJsonUseCase>;
