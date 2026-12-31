import type { Actor } from "@/modules/shared/entities/auth/actor";
import type { MarChart, RecordDoseInput, WithdrawDoseInput } from "../../entities/mar";

/**
 * The nurse's medication chart: the doses due from the doctor's stay medicines, and what was recorded for each as a
 * MedicationAdministration (through the gateway with the nurse's own token). `record` and `withdraw` answer with nothing: the
 * page reads the chart again.
 */
export interface MarService {
  chart(actor: Actor, stayId: string, day: string): Promise<MarChart>;
  /** Records a dose as given or not given; the stay must be in progress and the same dose cannot be recorded twice. */
  record(actor: Actor, input: RecordDoseInput, givenAt: string | null): Promise<void>;
  /** Marks a recorded dose as entered in error, so it can be recorded again. */
  withdraw(actor: Actor, input: WithdrawDoseInput): Promise<void>;
}
