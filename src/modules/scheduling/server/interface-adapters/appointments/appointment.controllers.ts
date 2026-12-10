import "server-only";

import { getActor } from "@/modules/shared/server/auth/actor";
import type { DoctorOption, TAppointmentChange, TWalkInBooking } from "../../../entities/appointment";
import type { Appointment } from "../../../entities/booking/fhir";
import { scheduling } from "../../di";

/** Entry point for a page: the newest appointments, of one patient or of everyone. */
export async function listAppointmentsController(query: { patientId?: string } = {}): Promise<Appointment[]> {
  return scheduling("ListAppointments")(await getActor(), query);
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
