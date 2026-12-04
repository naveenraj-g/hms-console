import type { Actor } from "@/modules/shared/entities/auth/actor";
import type { Organization } from "../../../entities/organization";
import type { OrganizationCommand, OrganizationsService } from "../../domain/organizations.service";
import { normaliseOrganization } from "./normalise-organization";
import { assertOrganizationPlacement } from "./organization-placement";

/** Creates an organization (see `normaliseOrganization` and `assertOrganizationPlacement` for the rules applied first). */
export const createOrganizationUseCase =
  (service: OrganizationsService) =>
  async (actor: Actor, command: OrganizationCommand): Promise<Organization> => {
    const normalised = normaliseOrganization(command);
    await assertOrganizationPlacement(service, actor, { parentReference: normalised.partOf.reference, active: normalised.active });
    return service.create(actor, normalised);
  };

export type CreateOrganization = ReturnType<typeof createOrganizationUseCase>;
