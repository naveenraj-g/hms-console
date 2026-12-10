import "server-only";

import { getActor } from "@/modules/shared/server/auth/actor";
import type { TableQuery } from "@/modules/shared/entities/table/search-params";
import { listPage, toListQuery } from "@/modules/shared/server/fhir/resource-service";
import { appointmentsQueryConfig, type AppointmentSortField, type DoctorOption, type TAppointmentChange, type TWalkInBooking } from "../../../entities/appointment";
import type { Appointment } from "../../../entities/booking/fhir";
import { scheduling } from "../../di";

export interface AppointmentsPage {
  appointments: Appointment[];
  /** Appointments matching the query, across all pages. */
  rowCount: number;
}

/** Entry point for a page: one page of appointments (of one patient, or everyone's), sorted and filtered by the FHIR server. */
export async function listAppointmentsController(query: TableQuery, patientId?: string): Promise<AppointmentsPage> {
  const actor = await getActor();
  const list = scheduling("ListAppointments");
  const page = await listPage((q) => list(actor, q, patientId), toListQuery<AppointmentSortField>(query, appointmentsQueryConfig));
  return { appointments: page.items, rowCount: page.total };
}

/** Entry point for the booking page: the doctors that can be booked. */
export async function listDoctorsController(): Promise<DoctorOption[]> {
  return scheduling("ListDoctors")(await getActor());
}

/** Entry point for the walk-in action: validated booking in, `{ id }` out. */
export async function bookWalkInController(input: TWalkInBooking): Promise<{ id: string }> {
  const created = await scheduling("BookWalkIn")(await getActor(), input);
  return { id: created.id };
}

/** Entry point for the change action (arrived, completed, edited, cancelled). */
export async function changeAppointmentController(input: TAppointmentChange): Promise<{ id: string }> {
  const changed = await scheduling("ChangeAppointment")(await getActor(), input);
  return { id: changed.id };
}
