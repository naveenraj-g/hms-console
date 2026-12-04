import type { Actor } from "@/modules/shared/entities/auth/actor";
import type { PractitionerRolesService } from "../../domain/practitioner-roles.service";

/** Deletes a practitionerRole. The FHIR server decides whether it may go (for example it refuses while others point at it). */
export const deletePractitionerRoleUseCase =
  (service: PractitionerRolesService) =>
  (actor: Actor, id: string): Promise<void> =>
    service.delete(actor, id);

export type DeletePractitionerRole = ReturnType<typeof deletePractitionerRoleUseCase>;
