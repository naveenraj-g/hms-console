import type { Actor } from "@/modules/shared/entities/auth/actor";
import type { ResourceView } from "@/modules/shared/server/fhir/resource-service";
import type { Organization } from "../../../entities/organization";
import type { OrganizationsService } from "../../domain/organizations.service";

/** One organization for the quick-view drawer: the record and its FHIR JSON (NOT_FOUND when it does not exist). */
export const viewOrganizationUseCase =
  (service: OrganizationsService) =>
  (actor: Actor, id: string): Promise<ResourceView<Organization>> =>
    service.view(actor, id);

export type ViewOrganization = ReturnType<typeof viewOrganizationUseCase>;
