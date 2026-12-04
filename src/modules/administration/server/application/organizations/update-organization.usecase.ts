import type { Actor } from "@/modules/shared/entities/auth/actor";
import { ValidationError } from "@/modules/shared/server/errors";
import type { Organization } from "../../../entities/organization";
import type { OrganizationCommand, OrganizationsService } from "../../domain/organizations.service";
import { normaliseOrganization } from "./normalise-organization";

/**
 * Updates an organization with everything the form holds; elements left empty are removed from the record.
 * An organization cannot be its own parent (the FHIR server also refuses longer loops, such as A in B in A).
 */
export const updateOrganizationUseCase =
  (service: OrganizationsService) =>
  (actor: Actor, id: string, command: OrganizationCommand): Promise<Organization> => {
    if (command.partOf.reference === `Organization/${id}`) {
      throw new ValidationError("An organization cannot be part of itself", { "partOf.reference": ["validation.invalidOption"] });
    }
    return service.update(actor, id, normaliseOrganization(command));
  };

export type UpdateOrganization = ReturnType<typeof updateOrganizationUseCase>;
