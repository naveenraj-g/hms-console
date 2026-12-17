import type { Actor } from "@/modules/shared/entities/auth/actor";
import { isStaff, type PractitionerAccount } from "../../../entities/practitioner-account";
import type { MembersService } from "../../domain/members.service";
import type { PractitionersService } from "../../domain/practitioners.service";

/** Who is linked to a practitioner, and who could be. */
export const getPractitionerAccountUseCase =
  (service: PractitionersService, members: MembersService) =>
  async (actor: Actor, id: string): Promise<PractitionerAccount> => {
    const [links, everyone] = await Promise.all([service.listUserLinks(actor, id), members.list(actor)]);
    const current = links.find((link) => link.practitionerId === id)?.userId ?? null;
    const elsewhere = new Map(links.filter((link) => link.practitionerId !== id && link.userId).map((link) => [link.userId, link.name]));

    const staff = everyone
      .filter(isStaff)
      .map((member) => {
        const linkedTo = elsewhere.get(member.userId);
        return linkedTo ? { ...member, linkedTo } : member;
      })
      .sort((a, b) => a.name.localeCompare(b.name));

    return { linked: current ? { userId: current, member: everyone.find((member) => member.userId === current) ?? null } : null, staff };
  };

export type GetPractitionerAccount = ReturnType<typeof getPractitionerAccountUseCase>;
