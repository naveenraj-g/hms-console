import type { Actor } from "@/modules/shared/entities/auth/actor";
import type { Lifestyle, LifestyleEntry, LifestyleValues } from "../../entities/lifestyle";

/** One entry with the FHIR Observations it is made of (one per habit), for the quick view. */
export interface EntryView {
  entry: LifestyleEntry;
  observations: Record<string, unknown>[];
}

/**
 * The lifestyle habits of a visit, kept as Observations (category social-history) in the patient record. Like the vitals,
 * `add` and `edit` answer with nothing: the page reads the list again.
 */
export interface LifestyleService {
  get(actor: Actor, appointmentId: string): Promise<Lifestyle>;
  /** One entry and its Observations; NOT_FOUND when the visit has no such entry. */
  view(actor: Actor, appointmentId: string, entryId: string): Promise<EntryView>;
  /** The patient's newest entry from any visit, to pre-fill a new one; null when there is none. */
  last(actor: Actor, appointmentId: string): Promise<LifestyleValues | null>;
  add(actor: Actor, appointmentId: string, values: LifestyleValues, takenAt: string | null): Promise<void>;
  edit(actor: Actor, appointmentId: string, entryId: string, values: LifestyleValues, takenAt: string | null): Promise<void>;
}
