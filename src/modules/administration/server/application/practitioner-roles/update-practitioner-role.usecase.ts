import type { Actor } from "@/modules/shared/entities/auth/actor";
import type { PractitionerRole, TPractitionerRoleForm } from "../../../entities/practitioner-role";
import type { PractitionerRolesService } from "../../domain/practitioner-roles.service";
import { normalisePractitionerRole } from "./normalise-practitioner-role";

/** Updates a practitionerRole with everything the form holds; elements left empty are removed from the record. */
export const updatePractitionerRoleUseCase =
  (service: PractitionerRolesService) =>
  (actor: Actor, id: string, command: TPractitionerRoleForm): Promise<PractitionerRole> =>
    service.update(actor, id, normalisePractitionerRole(command));

export type UpdatePractitionerRole = ReturnType<typeof updatePractitionerRoleUseCase>;
