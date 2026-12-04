import type { Actor } from "@/modules/shared/entities/auth/actor";
import { assertNoDependencies } from "@/modules/shared/server/fhir/dependencies";
import type { Organization } from "../../../entities/organization";
import type { OrganizationCommand, OrganizationsService } from "../../domain/organizations.service";
import { normaliseOrganization } from "./normalise-organization";
import { assertOrganizationPlacement } from "./organization-placement";

/**
 * Updates an organization with everything the form holds; elements left empty are removed from the record.
 * When the parent changes, the placement rules apply (no loops, the parent exists and is active); an unchanged
 * parent is not checked again, so an old record can still be edited after its parent was deactivated. Turning it
 * off is refused while active records still depend on it (`assertNoDependencies`).
 */
export const updateOrganizationUseCase =
  (service: OrganizationsService) =>
  async (actor: Actor, id: string, command: OrganizationCommand): Promise<Organization> => {
    const normalised = normaliseOrganization(command);
    const existing = await service.get(actor, id);
    if (normalised.partOf.reference !== existing.partOf.reference) {
      await assertOrganizationPlacement(service, actor, { id, parentReference: normalised.partOf.reference, active: normalised.active });
    }
    // Turning an organization off while others still depend on it would leave them pointing at something inactive.
    if (existing.active && !normalised.active) await assertNoDependencies(service, actor, id, "deactivate");
    return service.update(actor, id, normalised);
  };

export type UpdateOrganization = ReturnType<typeof updateOrganizationUseCase>;
