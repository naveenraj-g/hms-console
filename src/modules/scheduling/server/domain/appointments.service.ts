import type { Actor } from "@/modules/shared/entities/auth/actor";
import type { ListQuery, Page } from "@/modules/shared/server/fhir/resource-service";
import type { AppointmentScope, AppointmentSortField, DoctorOption } from "../../entities/appointment";
import type { AppointmentViewData } from "../../entities/appointment-detail";
import type { Appointment } from "../../entities/booking/fhir";

/** What the application needs from Appointment data (the "port"); the tenant comes from the actor's token. */
export interface AppointmentsService {
  /** One page of appointments (of one patient when `patientId` is given), filtered and sorted by the FHIR server. */
  list(actor: Actor, query: ListQuery<AppointmentSortField>, patientId?: string, scope?: AppointmentScope): Promise<Page<Appointment>>;
  /** One appointment with its referral and the referral's letters, for the quick view; null when it does not exist. */
  view(actor: Actor, id: string): Promise<AppointmentViewData | null>;
  create(actor: Actor, resource: Record<string, unknown>): Promise<Appointment>;
  /** A merge-patch: an element sent as `null` is removed, one left out is kept. */
  update(actor: Actor, id: string, patch: Record<string, unknown>): Promise<Appointment>;
}

/** The doctors that can be booked: practitioner roles with their practitioner, service and place. */
export interface DoctorsService {
  /** Active roles, or the one role `id` (active or not). */
  list(actor: Actor, query: { id?: string; count: number }): Promise<DoctorOption[]>;
}
