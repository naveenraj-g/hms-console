import type { Actor } from "@/modules/shared/entities/auth/actor";
import type { Prescription } from "../../entities/pharmacy";

/** What the pharmacy needs from the clinic's records (the "port"). */
export interface PrescriptionsService {
  /** The patient's active prescriptions with their payment and dispense. */
  listForPatient(actor: Actor, patientId: string): Promise<Prescription[]>;
  /** Hands the prescription over: one completed MedicationDispense for the billed units. The use case has checked it is paid. */
  dispense(actor: Actor, patientId: string, prescription: Prescription): Promise<void>;
}
