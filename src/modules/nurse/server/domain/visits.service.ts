import type { Actor } from "@/modules/shared/entities/auth/actor";
import type { NurseVisit } from "../../entities/visit";

/** What the application needs from the clinic's appointments (the "port"); the tenant comes from the actor's token. */
export interface VisitsService {
  /** Appointments (booked, arrived, fulfilled) that start at or after `since`, soonest first. */
  listSince(actor: Actor, since: string): Promise<NurseVisit[]>;
  /** One appointment, or null. */
  find(actor: Actor, id: string): Promise<NurseVisit | null>;
  /** The Practitioner record the signed-in user is linked to, or null when the account is not linked. */
  me(actor: Actor): Promise<{ id: string } | null>;
}
