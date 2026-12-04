import type { Actor } from "@/modules/shared/entities/auth/actor";
import { assertNoDependencies } from "@/modules/shared/server/fhir/dependencies";
import type { OrganizationsService } from "../../domain/organizations.service";

/** Deletes an organization, unless something still points at it (child organizations, services, locations, roles): those come first. */
export const deleteOrganizationUseCase =
  (service: OrganizationsService) =>
  async (actor: Actor, id: string): Promise<void> => {
    await assertNoDependencies(service, actor, id, "delete");
    await service.delete(actor, id);
  };

export type DeleteOrganization = ReturnType<typeof deleteOrganizationUseCase>;
