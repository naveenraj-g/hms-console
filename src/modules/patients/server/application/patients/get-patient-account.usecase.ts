import type { MemberQuery, UserAccount } from "@/modules/shared/entities/accounts";
import type { Actor } from "@/modules/shared/entities/auth/actor";
import type { MembersService } from "@/modules/shared/server/members";
import type { PatientsService } from "../../domain/patients.service";

/**
 * Who is linked to a patient, and one page of the people who could be. Unlike practitioners, who is linked to
 * ANOTHER patient is not shown (that means reading every patient); the gateway refuses a second link.
 */
export const getPatientAccountUseCase =
  (service: PatientsService, members: MembersService) =>
  async (actor: Actor, id: string, query: MemberQuery): Promise<UserAccount> => {
    const [link, page] = await Promise.all([service.getUserLink(actor, id), members.search(actor, "patient", query)]);
    const current = link.userId;
    return {
      linked: current ? { userId: current, member: await members.find(actor, "patient", current) } : null,
      choices: page.members,
      total: page.total,
      roles: page.roles,
    };
  };

export type GetPatientAccount = ReturnType<typeof getPatientAccountUseCase>;
