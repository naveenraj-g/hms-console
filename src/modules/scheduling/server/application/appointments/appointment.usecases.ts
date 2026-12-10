import type { Actor } from "@/modules/shared/entities/auth/actor";
import { NotFoundError } from "@/modules/shared/server/errors";
import { changePatch, walkInResource, type DoctorOption, type TAppointmentChange, type TWalkInBooking } from "../../../entities/appointment";
import type { Appointment } from "../../../entities/booking/fhir";
import type { AppointmentsService, DoctorsService } from "../../domain/appointments.service";

/** How many appointments one page shows (newest first). A real paged list comes when the clinic has the volume. */
const LIST_SIZE = 100;

export const listAppointmentsUseCase =
  (service: AppointmentsService) =>
  (actor: Actor, query: { patientId?: string }): Promise<Appointment[]> =>
    service.list(actor, { patientId: query.patientId, count: LIST_SIZE });

export const listDoctorsUseCase =
  (service: DoctorsService) =>
  (actor: Actor): Promise<DoctorOption[]> =>
    service.list(actor, { count: 100 });

/** Books a walk-in: the doctor is read again here, so the record carries what the server knows, not what the browser sent. */
export const bookWalkInUseCase =
  (appointments: AppointmentsService, doctors: DoctorsService) =>
  async (actor: Actor, input: TWalkInBooking): Promise<Appointment> => {
    const [doctor] = await doctors.list(actor, { id: input.doctorId, count: 1 });
    if (!doctor) throw new NotFoundError();
    return appointments.create(actor, walkInResource({ doctor, patientId: input.patientId, status: input.status, visitType: input.visitType, reason: input.reason, now: new Date() }));
  };

export const changeAppointmentUseCase =
  (service: AppointmentsService) =>
  (actor: Actor, input: TAppointmentChange): Promise<Appointment> =>
    service.update(actor, input.id, changePatch(input, new Date()));

export type ListAppointments = ReturnType<typeof listAppointmentsUseCase>;
export type ListDoctors = ReturnType<typeof listDoctorsUseCase>;
export type BookWalkIn = ReturnType<typeof bookWalkInUseCase>;
export type ChangeAppointment = ReturnType<typeof changeAppointmentUseCase>;
