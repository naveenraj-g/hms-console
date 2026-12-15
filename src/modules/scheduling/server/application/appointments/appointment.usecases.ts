import type { Actor } from "@/modules/shared/entities/auth/actor";
import { NotFoundError } from "@/modules/shared/server/errors";
import { boundedQuery, type ListQuery, type Page } from "@/modules/shared/server/fhir/resource-service";
import { changePatch, walkInResource, type AppointmentScope, type AppointmentSortField, type DoctorOption, type TAppointmentChange, type TWalkInBooking } from "../../../entities/appointment";
import type { AppointmentViewData } from "../../../entities/appointment-detail";
import type { Appointment } from "../../../entities/booking/fhir";
import type { AppointmentsService, DoctorsService } from "../../domain/appointments.service";
import type { ReferralsService } from "../../domain/referrals.service";
import { referralResource } from "../../../entities/referral";

/** One page of appointments; the page and page size are kept within bounds. */
export const listAppointmentsUseCase =
  (service: AppointmentsService) =>
  (actor: Actor, query: ListQuery<AppointmentSortField>, patientId?: string, scope?: AppointmentScope): Promise<Page<Appointment>> =>
    service.list(actor, boundedQuery(query), patientId, scope);

export const listDoctorsUseCase =
  (service: DoctorsService) =>
  (actor: Actor): Promise<DoctorOption[]> =>
    service.list(actor, { count: 100 });

/**
 * Books a walk-in: the doctor is read again here, so the record carries what the server knows, not what the browser sent.
 * When another doctor sent the patient, the referral (a ServiceRequest) is saved first, with the letter attached, and
 * the appointment is based on it. If the appointment then fails, the referral stays; nothing else is lost.
 */
export const bookWalkInUseCase =
  (appointments: AppointmentsService, doctors: DoctorsService, referrals: ReferralsService) =>
  async (actor: Actor, input: TWalkInBooking): Promise<Appointment> => {
    const [doctor] = await doctors.list(actor, { id: input.doctorId, count: 1 });
    if (!doctor) throw new NotFoundError();
    const now = new Date();
    let referralId: string | undefined;
    if (input.referral) {
      await referrals.assertDocumentsOf(actor, input.patientId, input.referral.documentIds);
      referralId = (await referrals.create(actor, referralResource({ doctor, patientId: input.patientId, referral: input.referral, now }))).id;
    }
    return appointments.create(actor, walkInResource({ doctor, patientId: input.patientId, status: input.status, visitType: input.visitType, reason: input.reason, now, referralId }));
  };

/** One appointment for the quick view: its details, its referral and the FHIR JSON of each. */
export const viewAppointmentUseCase =
  (service: AppointmentsService) =>
  async (actor: Actor, id: string): Promise<AppointmentViewData> => {
    const view = await service.view(actor, id);
    if (!view) throw new NotFoundError();
    return view;
  };

export const changeAppointmentUseCase =
  (service: AppointmentsService) =>
  (actor: Actor, input: TAppointmentChange): Promise<Appointment> =>
    service.update(actor, input.id, changePatch(input, new Date()));

export type ListAppointments = ReturnType<typeof listAppointmentsUseCase>;
export type ListDoctors = ReturnType<typeof listDoctorsUseCase>;
export type BookWalkIn = ReturnType<typeof bookWalkInUseCase>;
export type ViewAppointment = ReturnType<typeof viewAppointmentUseCase>;
export type ChangeAppointment = ReturnType<typeof changeAppointmentUseCase>;
