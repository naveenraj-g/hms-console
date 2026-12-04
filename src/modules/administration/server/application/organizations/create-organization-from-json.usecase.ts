import type { Actor } from "@/modules/shared/entities/auth/actor";
import { parseFhirResourceJson } from "@/modules/shared/server/fhir/json-import";
import type { Organization } from "../../../entities/organization";
import type { OrganizationsService } from "../../domain/organizations.service";
import { assertOrganizationPlacement, placementFromFhir } from "./organization-placement";

/**
 * Creates an organization from a pasted FHIR R4 resource (see `parseFhirResourceJson` for what is checked
 * and dropped first). The same placement rules as the form apply to its `partOf`; the FHIR server validates the rest.
 */
export const createOrganizationFromJsonUseCase =
  (service: OrganizationsService) =>
  async (actor: Actor, json: string): Promise<Organization> => {
    const resource = parseFhirResourceJson(json, "Organization");
    await assertOrganizationPlacement(service, actor, placementFromFhir(resource));
    return service.createFromFhir(actor, resource);
  };

export type CreateOrganizationFromJson = ReturnType<typeof createOrganizationFromJsonUseCase>;
