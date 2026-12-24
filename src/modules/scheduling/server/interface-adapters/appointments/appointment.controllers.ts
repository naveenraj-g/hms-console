import "server-only";

import { getActor } from "@/modules/shared/server/auth/actor";
import type { TableQuery } from "@/modules/shared/entities/table/search-params";
import { listPage, toListQuery } from "@/modules/shared/server/fhir/resource-service";
import { APPOINTMENT_TABS, appointmentsQueryConfig, type AppointmentCounts, type AppointmentScope, type AppointmentSortField, type DoctorOption, type TAppointmentChange, type TWalkInBooking } from "../../../entities/appointment";
import type { AppointmentViewData } from "../../../entities/appointment-detail";
import type { Appointment } from "../../../entities/booking/fhir";
import { scheduling } from "../../di";

export interface AppointmentsPage {
  appointments: Appointment[];
  /** Appointments matching the query, across all pages. */
  rowCount: number;
  /** How many appointments each tab holds (without the filters), for the tab labels. */
  counts: AppointmentCounts;
}

/** Entry point for a page: one page of appointments (of one patient, or everyone's), sorted and filtered by the FHIR server. */
export async function listAppointmentsController(query: TableQuery, patientId: string | undefined, scope: AppointmentScope): Promise<AppointmentsPage> {
  const actor = await getActor();
  const list = scheduling("ListAppointments");
  // One page for the open tab, and one-row reads that only give the other tabs' counts (the FHIR server counts them).
  const countOf = (tab: AppointmentScope["tab"]) => list(actor, { search: "", filters: {}, page: 1, pageSize: 1 }, patientId, { tab }).then((page) => page.total);
  const [page, ...totals] = await Promise.all([
    listPage((q) => list(actor, q, patientId, scope), toListQuery<AppointmentSortField>(query, appointmentsQueryConfig)),
    ...APPOINTMENT_TABS.map(countOf),
  ]);
  const counts = Object.fromEntries(APPOINTMENT_TABS.map((tab, index) => [tab, totals[index]])) as AppointmentCounts;
  return { appointments: page.items, rowCount: page.total, counts };
}

/** Entry point for the booking page: the doctors that can be booked. */
export async function listDoctorsController(): Promise<DoctorOption[]> {
  return scheduling("ListDoctors")(await getActor());
}

/** Entry point for the walk-in action: validated booking in, `{ id }` out. */
export async function bookWalkInController(input: TWalkInBooking): Promise<{ id: string }> {
  const actor = await getActor();
  const created = await scheduling("BookWalkIn")(actor, input);
  // The patient is told once the booking is safely saved. This never fails the booking (see the use case).
  await scheduling("NotifyAppointmentBooked")(actor, { appointment: created, patientId: input.patientId });
  return { id: created.id };
}

/** Entry point for the quick-view route: one appointment with its referral and letters. */
export async function viewAppointmentController(id: string): Promise<AppointmentViewData> {
  return scheduling("ViewAppointment")(await getActor(), id);
}

/** Entry point for the change action (arrived, completed, edited, cancelled). */
export async function changeAppointmentController(input: TAppointmentChange): Promise<{ id: string }> {
  const changed = await scheduling("ChangeAppointment")(await getActor(), input);
  return { id: changed.id };
}
