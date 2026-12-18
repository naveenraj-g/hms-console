import type { MemberQuery, OrgMember } from "@/modules/shared/entities/accounts";
import type { Actor } from "@/modules/shared/entities/auth/actor";

/** `patient`: members with the patient role. `staff`: everyone who is more than a patient. */
export type MemberKind = "patient" | "staff";

export interface MemberPage {
  members: OrgMember[];
  total: number;
  roles: string[];
}

/** The people of the caller's active organisation, from the identity server. */
export interface MembersService {
  /** One page, filtered and searched by the identity server. */
  search(actor: Actor, kind: MemberKind, query: MemberQuery): Promise<MemberPage>;
  /** One member, whatever their roles; null when not in the organisation. */
  find(actor: Actor, kind: MemberKind, userId: string): Promise<OrgMember | null>;
}
