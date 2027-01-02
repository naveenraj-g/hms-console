import type { Actor } from "@/modules/shared/entities/auth/actor";
import type { MarChart } from "@/modules/shared/entities/mar";
import type { Round, StayChart } from "@/modules/shared/entities/stay-chart";

/**
 * What the nurses recorded for an inpatient stay, as the doctor reads it (the "port"). Read only: the nurse module writes all of it.
 * The gateway checks the doctor's own `observation:read`, `medication_request:read`, `medication_administration:read` and
 * `medication_dispense:read`.
 */
export interface StayNursingService {
  /** The rounds (vitals, intake and output, notes, shift reports) of one chart day. */
  chart(actor: Actor, stayId: string, day: string): Promise<StayChart>;
  /** One round with the FHIR Observations it is made of (the quick view); NOT_FOUND when the chart day has no such round. */
  view(actor: Actor, stayId: string, roundId: string, day: string): Promise<{ round: Round; observations: Record<string, unknown>[] }>;
  /** The stay's medicines for one chart day: the doses due, what the nurses recorded, what the pharmacy did, and the last dose given of each. */
  medicines(actor: Actor, stayId: string, day: string): Promise<MarChart>;
}
