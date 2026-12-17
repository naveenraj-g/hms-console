import type { Actor } from "@/modules/shared/entities/auth/actor";
import type { Visit } from "../../entities/chart";

/** The signed-in user's own Practitioner record. */
export interface Doctor {
  id: string;
  name: string;
}

/** What the application needs from the doctor's outpatient data (the "port"); the tenant comes from the actor's token. */
export interface VisitsService {
  /** The practitioner record linked to the caller, or null when the account has none. */
  findMe(actor: Actor): Promise<Doctor | null>;
  /** The doctor's appointments: from `since` onwards (soonest first) and before it (newest first). */
  listVisits(actor: Actor, practitionerId: string, since: string): Promise<Visit[]>;
  /** One appointment, only when it is this doctor's. */
  findVisit(actor: Actor, practitionerId: string, id: string): Promise<Visit | null>;
}
