import type { Actor } from "@/modules/shared/entities/auth/actor";
import type { Organization } from "../../../entities/organization";
import type { OrganizationCommand, OrganizationsService } from "../../domain/organizations.service";
import { normaliseOrganization } from "./normalise-organization";

/** Creates an organization (see `normaliseOrganization` for the rules applied first). */
export const createOrganizationUseCase =
  (service: OrganizationsService) =>
  (actor: Actor, command: OrganizationCommand): Promise<Organization> =>
    service.create(actor, normaliseOrganization(command));

export type CreateOrganization = ReturnType<typeof createOrganizationUseCase>;
