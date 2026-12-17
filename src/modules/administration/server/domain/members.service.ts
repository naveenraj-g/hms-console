import type { Actor } from "@/modules/shared/entities/auth/actor";
import type { StaffMember } from "../../entities/practitioner-account";

/** The people of the caller's active organisation, from the identity server. */
export interface MembersService {
  list(actor: Actor): Promise<StaffMember[]>;
}
