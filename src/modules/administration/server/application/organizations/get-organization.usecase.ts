import type { Actor } from "@/modules/shared/entities/auth/actor";
import type { Organization } from "../../../entities/organization";
import type { OrganizationsService } from "../../domain/organizations.service";

/** One organization by id (NOT_FOUND when it does not exist). */
export const getOrganizationUseCase =
  (service: OrganizationsService) =>
  (actor: Actor, id: string): Promise<Organization> =>
    service.get(actor, id);

export type GetOrganization = ReturnType<typeof getOrganizationUseCase>;
