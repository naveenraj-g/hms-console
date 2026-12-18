import { isPatientMember } from "@/modules/shared/entities/accounts";
import type { Actor } from "@/modules/shared/entities/auth/actor";
import type { UserLink } from "@/modules/shared/entities/fhir";
import { ValidationError } from "@/modules/shared/server/errors";
import type { MembersService } from "@/modules/shared/server/members";
import type { PatientsService } from "../../domain/patients.service";

/**
 * Links a user to a patient, replacing any previous link. The FHIR server takes any user id, so it is checked
 * here: only a member of the caller's organisation with the patient role. The gateway allows one patient per user.
 */
export const linkPatientUserUseCase =
  (service: PatientsService, members: MembersService) =>
  async (actor: Actor, id: string, userId: string): Promise<UserLink> => {
    const wanted = userId.trim();
    const member = await members.find(actor, "patient", wanted);
    if (!member || !isPatientMember(member)) throw new ValidationError("Not a patient user of this organisation", { userId: ["validation.invalidOption"] });
    return service.linkUser(actor, id, wanted);
  };

export type LinkPatientUser = ReturnType<typeof linkPatientUserUseCase>;
