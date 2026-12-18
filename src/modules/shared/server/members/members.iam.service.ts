import { headers } from "next/headers";
import { z } from "zod";
import { MEMBERS_PAGE, type MemberQuery, type OrgMember } from "@/modules/shared/entities/accounts";
import type { Actor } from "@/modules/shared/entities/auth/actor";
import { iamCookies } from "@/modules/shared/server/auth/gateway-token";
import { upstreamFetch } from "@/modules/shared/server/http";
import type { MemberKind, MemberPage, MembersService } from "./members.service";

const SearchSchema = z.object({
  total: z.number(),
  roles: z.array(z.string()),
  members: z.array(z.object({ userId: z.string(), name: z.string().nullish(), email: z.string(), role: z.string() })),
});

/**
 * IAM's `/api/organization-members/search` for the organisation that is active in the caller's IAM session, asked
 * with their own IAM cookie (the same way the gateway token is fetched), so IAM decides what they may see. IAM
 * needs `patient:link` or `practitioner:link`, by the kind asked for.
 */
export class MembersIamService implements MembersService {
  async search(_actor: Actor, kind: MemberKind, { q, role, offset }: MemberQuery): Promise<MemberPage> {
    void _actor;
    return this.read({ kind, q, role, offset, limit: MEMBERS_PAGE });
  }

  async find(_actor: Actor, kind: MemberKind, userId: string): Promise<OrgMember | null> {
    void _actor;
    const { members } = await this.read({ kind, userId, limit: 1 });
    return members.find((member) => member.userId === userId) ?? null;
  }

  private async read(query: Record<string, string | number>): Promise<MemberPage> {
    const cookie = iamCookies((await headers()).get("cookie"));
    const data = await upstreamFetch({
      service: "iam",
      operation: "searchMembers",
      url: `${process.env.BETTER_AUTH_URL}/api/organization-members/search`,
      query,
      headers: { cookie },
      schema: SearchSchema,
    });
    return {
      total: data.total,
      roles: data.roles,
      members: data.members.map((member) => ({
        userId: member.userId,
        name: member.name || member.email,
        email: member.email,
        roles: member.role.split(",").map((role) => role.trim()).filter(Boolean),
      })),
    };
  }
}
