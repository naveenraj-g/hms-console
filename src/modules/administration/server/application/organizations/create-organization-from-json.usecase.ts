import type { Actor } from "@/modules/shared/entities/auth/actor";
import { parseFhirResourceJson } from "@/modules/shared/server/fhir/json-import";
import type { Organization } from "../../../entities/organization";
import type { OrganizationsService } from "../../domain/organizations.service";

/**
 * Creates an organization from a pasted FHIR R4 resource (see `parseFhirResourceJson` for what is checked
 * and dropped first). The FHIR server validates the rest.
 */
export const createOrganizationFromJsonUseCase =
  (service: OrganizationsService) =>
  (actor: Actor, json: string): Promise<Organization> =>
    service.createFromFhir(actor, parseFhirResourceJson(json, "Organization"));

export type CreateOrganizationFromJson = ReturnType<typeof createOrganizationFromJsonUseCase>;
