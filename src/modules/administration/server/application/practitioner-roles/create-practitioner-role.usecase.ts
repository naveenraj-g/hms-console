import type { Actor } from "@/modules/shared/entities/auth/actor";
import type { PractitionerRole, TPractitionerRoleForm } from "../../../entities/practitioner-role";
import type { PractitionerRolesService } from "../../domain/practitioner-roles.service";
import { normalisePractitionerRole } from "./normalise-practitioner-role";

/** Creates a practitionerRole (see `normalisePractitionerRole` for the rules applied first). */
export const createPractitionerRoleUseCase =
  (service: PractitionerRolesService) =>
  (actor: Actor, command: TPractitionerRoleForm): Promise<PractitionerRole> =>
    service.create(actor, normalisePractitionerRole(command));

export type CreatePractitionerRole = ReturnType<typeof createPractitionerRoleUseCase>;
