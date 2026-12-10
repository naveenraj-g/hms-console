import type { Actor } from "@/modules/shared/entities/auth/actor";
import type { DoctorOption } from "../../entities/appointment";
import type { Appointment } from "../../entities/booking/fhir";

/** What the application needs from Appointment data (the "port"); the tenant comes from the actor's token. */
export interface AppointmentsService {
  /** The newest appointments (of one patient when `patientId` is given). */
  list(actor: Actor, query: { patientId?: string; count: number }): Promise<Appointment[]>;
  create(actor: Actor, resource: Record<string, unknown>): Promise<Appointment>;
  /** A merge-patch: an element sent as `null` is removed, one left out is kept. */
  update(actor: Actor, id: string, patch: Record<string, unknown>): Promise<Appointment>;
}

/** The doctors that can be booked: practitioner roles with their practitioner, service and place. */
export interface DoctorsService {
  /** Active roles, or the one role `id` (active or not). */
  list(actor: Actor, query: { id?: string; count: number }): Promise<DoctorOption[]>;
}
