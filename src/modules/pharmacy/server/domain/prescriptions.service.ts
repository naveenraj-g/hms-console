import type { Actor } from "@/modules/shared/entities/auth/actor";
import type { Prescription, PrepareOutcome } from "../../entities/pharmacy";

/** What the pharmacist decided for a prescription. */
export interface PrepareDecision {
  outcome: PrepareOutcome;
  /** Units to give; only with `prepare`. */
  quantity: number;
  reason: string;
}

/** What the pharmacy needs from the clinic's records (the "port"). */
export interface PrescriptionsService {
  /** The patient's active prescriptions with their payment and dispense. */
  listForPatient(actor: Actor, patientId: string): Promise<Prescription[]>;
  /** Records the decision as the prescription's one MedicationDispense: created, or changed while nothing is billed. The use case has checked the rules. */
  prepare(actor: Actor, patientId: string, prescription: Prescription, decision: PrepareDecision): Promise<void>;
  /** Hands the prepared dispense over: it becomes `completed`. The use case has checked it is paid. */
  handOver(actor: Actor, prescription: Prescription): Promise<void>;
}
