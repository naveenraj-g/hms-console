import type { Actor } from "@/modules/shared/entities/auth/actor";
import type { Lifestyle, LifestyleEntry } from "@/modules/shared/entities/lifestyle";

/** The lifestyle habits the nurse recorded for a visit (the "port"). The doctor only reads them. */
export interface VisitLifestyleService {
  get(actor: Actor, appointmentId: string): Promise<Lifestyle>;
  /** One entry with the FHIR Observations it is made of (the quick view); NOT_FOUND when the visit has no such entry. */
  view(actor: Actor, appointmentId: string, entryId: string): Promise<{ entry: LifestyleEntry; observations: Record<string, unknown>[] }>;
}
