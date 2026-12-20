import type { Actor } from "@/modules/shared/entities/auth/actor";
import type { VitalValues, Vitals, VitalsReading } from "../../entities/vitals";

/** One reading with the FHIR Observations it is made of (one per measurement), for the quick view. */
export interface ReadingView {
  reading: VitalsReading;
  observations: Record<string, unknown>[];
}

/**
 * The vitals of a visit, kept as Observations in the patient record (the first reading also starts the visit's encounter).
 * `get` answers with the whole list; `add` and `edit` answer with nothing: the page reads the list again, and a failed read-back
 * after the writes would look like a failed save and invite a second, duplicate reading.
 */
export interface VitalsService {
  get(actor: Actor, appointmentId: string): Promise<Vitals>;
  /** One reading and its Observations; NOT_FOUND when the visit has no such reading. */
  view(actor: Actor, appointmentId: string, readingId: string): Promise<ReadingView>;
  /** A new reading, taken at `takenAt` (an ISO instant; null = now); the first one starts the visit's encounter. */
  add(actor: Actor, appointmentId: string, values: VitalValues, takenAt: string | null): Promise<void>;
  /** Replaces one reading's values (a measurement left empty is withdrawn); `takenAt` moves the whole reading in time (null = keep). */
  edit(actor: Actor, appointmentId: string, readingId: string, values: VitalValues, takenAt: string | null): Promise<void>;
}
