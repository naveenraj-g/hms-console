import type { Actor } from "@/modules/shared/entities/auth/actor";
import type { PractitionerRole } from "../../../entities/practitioner-role";
import type { PractitionerRolesService } from "../../domain/practitioner-roles.service";

/** One practitionerRole by id (NOT_FOUND when it does not exist). */
export const getPractitionerRoleUseCase =
  (service: PractitionerRolesService) =>
  (actor: Actor, id: string): Promise<PractitionerRole> =>
    service.get(actor, id);

export type GetPractitionerRole = ReturnType<typeof getPractitionerRoleUseCase>;
