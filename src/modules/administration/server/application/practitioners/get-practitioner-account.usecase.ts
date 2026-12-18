import type { MemberQuery, UserAccount } from "@/modules/shared/entities/accounts";
import type { Actor } from "@/modules/shared/entities/auth/actor";
import type { MembersService } from "@/modules/shared/server/members";
import type { PractitionersService } from "../../domain/practitioners.service";

/** Who is linked to a practitioner, and one page of the staff who could be. */
export const getPractitionerAccountUseCase =
  (service: PractitionersService, members: MembersService) =>
  async (actor: Actor, id: string, query: MemberQuery): Promise<UserAccount> => {
    const [links, page] = await Promise.all([service.listUserLinks(actor, id), members.search(actor, "staff", query)]);
    const current = links.find((link) => link.practitionerId === id)?.userId ?? null;
    const elsewhere = new Map(links.filter((link) => link.practitionerId !== id && link.userId).map((link) => [link.userId, link.name]));

    return {
      linked: current ? { userId: current, member: await members.find(actor, "staff", current) } : null,
      choices: page.members.map((member) => {
        const linkedTo = elsewhere.get(member.userId);
        return linkedTo ? { ...member, linkedTo } : member;
      }),
      total: page.total,
      roles: page.roles,
    };
  };

export type GetPractitionerAccount = ReturnType<typeof getPractitionerAccountUseCase>;
