import type { Actor } from "@/modules/shared/entities/auth/actor";

/** The visit's Encounter in the patient record (the "port"). One per appointment: the nurse's vitals may have started it already. */
export interface VisitEncountersService {
  /** The id of the appointment's Encounter, started (in progress) when there is none. */
  ensure(actor: Actor, appointmentId: string, patientId: string): Promise<string>;
}
