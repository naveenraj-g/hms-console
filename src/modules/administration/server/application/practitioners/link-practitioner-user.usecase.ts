import type { Actor } from "@/modules/shared/entities/auth/actor";
import type { UserLink } from "@/modules/shared/entities/fhir";
import { ValidationError } from "@/modules/shared/server/errors";
import { isStaff } from "../../../entities/practitioner-account";
import type { MembersService } from "../../domain/members.service";
import type { PractitionersService } from "../../domain/practitioners.service";

/**
 * Links a user to a practitioner, replacing any previous link. The FHIR server takes any user id, so it is checked
 * here: only a staff member of the caller's organisation. The gateway allows one practitioner per user.
 */
export const linkPractitionerUserUseCase =
  (service: PractitionersService, members: MembersService) =>
  async (actor: Actor, id: string, userId: string): Promise<UserLink> => {
    const wanted = userId.trim();
    const member = (await members.list(actor)).find((item) => item.userId === wanted);
    if (!member || !isStaff(member)) throw new ValidationError("Not a staff member of this organisation", { userId: ["validation.invalidOption"] });
    return service.linkUser(actor, id, wanted);
  };

export type LinkPractitionerUser = ReturnType<typeof linkPractitionerUserUseCase>;
