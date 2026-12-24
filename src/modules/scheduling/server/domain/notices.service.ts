import type { Actor } from "@/modules/shared/entities/auth/actor";

/** What the module needs to know about whom to write to. The address itself is read later by the sender. */
export interface PatientContact {
  /** The name to greet, as written on the record; empty when the record has none. */
  name: string;
  /** The first email address on the record, if any. */
  email?: string;
  /** The first mobile or other phone number on the record, if any (for WhatsApp later). */
  phone?: string;
}

export interface PatientContactService {
  /** The patient's name and contact points; null when the patient cannot be read. */
  get(actor: Actor, patientId: string): Promise<PatientContact | null>;
}

/** Saves a notice (a Communication) for the sending pipeline to pick up. */
export interface NoticesService {
  create(actor: Actor, resource: Record<string, unknown>): Promise<{ id: string }>;
}
