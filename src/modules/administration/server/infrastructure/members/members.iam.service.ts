import { headers } from "next/headers";
import { z } from "zod";
import type { Actor } from "@/modules/shared/entities/auth/actor";
import { iamCookies } from "@/modules/shared/server/auth/gateway-token";
import { UpstreamBadResponseError } from "@/modules/shared/server/errors";
import { upstreamFetch } from "@/modules/shared/server/http";
import type { StaffMember } from "../../../entities/practitioner-account";
import type { MembersService } from "../../domain/members.service";

const MembersSchema = z.object({
  total: z.number().nullish(),
  members: z.array(
    z.object({
      userId: z.string(),
      role: z.string(),
      user: z.object({ name: z.string().nullish(), email: z.string() }),
    }),
  ),
});

/** Far above a clinic's head count; more than this is reported, never silently cut. */
const LIMIT = 500;

/**
 * IAM's `organization/list-members` for the organisation that is active in the caller's IAM session, asked with
 * their own IAM cookie (the same way the gateway token is fetched), so IAM decides what they may see.
 */
export class MembersIamService implements MembersService {
  async list(_actor: Actor): Promise<StaffMember[]> {
    void _actor;
    const cookie = iamCookies((await headers()).get("cookie"));
    const data = await upstreamFetch({
      service: "iam",
      operation: "listMembers",
      url: `${process.env.BETTER_AUTH_URL}/api/auth/organization/list-members`,
      query: { limit: LIMIT },
      headers: { cookie },
      schema: MembersSchema,
    });
    if ((data.total ?? 0) > data.members.length) {
      throw new UpstreamBadResponseError("The organisation has more members than can be listed", { total: data.total });
    }
    return data.members.map((member) => ({
      userId: member.userId,
      name: member.user.name || member.user.email,
      email: member.user.email,
      roles: member.role.split(",").map((role) => role.trim()).filter(Boolean),
    }));
  }
}
