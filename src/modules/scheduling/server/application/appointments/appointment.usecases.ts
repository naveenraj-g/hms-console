import type { Actor } from "@/modules/shared/entities/auth/actor";
import { NotFoundError } from "@/modules/shared/server/errors";
import { boundedQuery, type ListQuery, type Page } from "@/modules/shared/server/fhir/resource-service";
import { changePatch, walkInResource, type AppointmentScope, type AppointmentSortField, type DoctorOption, type TAppointmentChange, type TWalkInBooking } from "../../../entities/appointment";
import type { Appointment } from "../../../entities/booking/fhir";
import type { AppointmentsService, DoctorsService } from "../../domain/appointments.service";

/** One page of appointments; the page and page size are kept within bounds. */
export const listAppointmentsUseCase =
  (service: AppointmentsService) =>
  (actor: Actor, query: ListQuery<AppointmentSortField>, patientId?: string, scope?: AppointmentScope): Promise<Page<Appointment>> =>
    service.list(actor, boundedQuery(query), patientId, scope);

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
