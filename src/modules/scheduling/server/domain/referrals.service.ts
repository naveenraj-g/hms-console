import type { Actor } from "@/modules/shared/entities/auth/actor";

/** What the application needs to save a referral (a ServiceRequest) and to check the letter attached to it. */
export interface ReferralsService {
  /** Saves the ServiceRequest; returns its id. */
  create(actor: Actor, resource: Record<string, unknown>): Promise<{ id: string }>;
  /** Throws when any of these documents is missing or belongs to another patient. */
  assertDocumentsOf(actor: Actor, patientId: string, documentIds: string[]): Promise<void>;
}
