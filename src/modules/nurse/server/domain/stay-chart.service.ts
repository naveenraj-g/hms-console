import type { Actor } from "@/modules/shared/entities/auth/actor";
import type { Round, SaveRoundInput, StayChart, StayHeader, WardStay } from "../../entities/stay-chart";

/**
 * The nurse's inpatient chart: who is in a bed, and the rounds (measurements and notes) written for a stay. Kept as
 * Observations in the patient record, through the gateway with the nurse's own token. `save` answers with nothing: the page
 * reads the chart again.
 */
export interface StayChartService {
  /** Every patient in a bed now. */
  ward(actor: Actor): Promise<WardStay[]>;
  /** One stay; null when it is not an inpatient stay of this clinic. */
  header(actor: Actor, stayId: string): Promise<StayHeader | null>;
  /** The rounds of one chart day (7 AM to 7 AM). */
  chart(actor: Actor, stayId: string, day: string): Promise<StayChart>;
  /** One round and the FHIR Observations it is made of, for the quick view. NOT_FOUND when the stay has no such round on that day. */
  view(actor: Actor, stayId: string, roundId: string, day: string): Promise<{ round: Round; observations: Record<string, unknown>[] }>;
  /** Adds a round (`roundId` empty) or changes one; the stay must be in progress. */
  save(actor: Actor, input: SaveRoundInput, takenAt: string | null): Promise<void>;
}
