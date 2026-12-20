import type { Actor } from "@/modules/shared/entities/auth/actor";
import type { Vitals, VitalsReading } from "@/modules/shared/entities/vitals";

/** The vitals the nurse recorded for a visit (the "port"). The doctor only reads them. */
export interface VisitVitalsService {
  get(actor: Actor, appointmentId: string): Promise<Vitals>;
  /** One reading with the FHIR Observations it is made of (the quick view); NOT_FOUND when the visit has no such reading. */
  view(actor: Actor, appointmentId: string, readingId: string): Promise<{ reading: VitalsReading; observations: Record<string, unknown>[] }>;
}
