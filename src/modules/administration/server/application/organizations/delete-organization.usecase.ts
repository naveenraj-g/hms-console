import type { Actor } from "@/modules/shared/entities/auth/actor";
import type { OrganizationsService } from "../../domain/organizations.service";

/** Deletes an organization. The FHIR server decides whether it may go (for example it refuses while others point at it). */
export const deleteOrganizationUseCase =
  (service: OrganizationsService) =>
  (actor: Actor, id: string): Promise<void> =>
    service.delete(actor, id);

export type DeleteOrganization = ReturnType<typeof deleteOrganizationUseCase>;
