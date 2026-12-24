import type { TypedContainer } from "@evyweb/ioctopus";
import { bookWalkInUseCase, changeAppointmentUseCase, listAppointmentsUseCase, listDoctorsUseCase, notifyAppointmentBookedUseCase, viewAppointmentUseCase } from "../../../application/appointments";
import { AppointmentsGraphqlService } from "../../../infrastructure/appointments";
import { DoctorsGraphqlService } from "../../../infrastructure/doctors";
import { NoticesGraphqlService, PatientContactGraphqlService } from "../../../infrastructure/notices";
import { ReferralsGraphqlService } from "../../../infrastructure/referrals";
import { schedulingNotices } from "../../../notices";
import type { SchedulingRegistry } from "../../types";

/** Appointments and the doctors to book: the services (built on the gateway client), then each use case. */
export function registerAppointmentsModule(container: TypedContainer<SchedulingRegistry>) {
  container.bind("AppointmentsService").toClass(AppointmentsGraphqlService, ["GraphQLClient"]);
  container.bind("DoctorsService").toClass(DoctorsGraphqlService, ["GraphQLClient"]);
  container.bind("ReferralsService").toClass(ReferralsGraphqlService, ["GraphQLClient"]);
  container.bind("NoticesService").toClass(NoticesGraphqlService, ["GraphQLClient"]);
  container.bind("PatientContactService").toClass(PatientContactGraphqlService, ["GraphQLClient"]);
  container.bind("AppointmentNotices").toValue(schedulingNotices);
  container.bind("ListAppointments").toHigherOrderFunction(listAppointmentsUseCase, ["AppointmentsService"]);
  container.bind("ListDoctors").toHigherOrderFunction(listDoctorsUseCase, ["DoctorsService"]);
  container.bind("BookWalkIn").toHigherOrderFunction(bookWalkInUseCase, ["AppointmentsService", "DoctorsService", "ReferralsService"]);
  container.bind("NotifyAppointmentBooked").toHigherOrderFunction(notifyAppointmentBookedUseCase, ["PatientContactService", "NoticesService", "AppointmentNotices"]);
  container.bind("ViewAppointment").toHigherOrderFunction(viewAppointmentUseCase, ["AppointmentsService"]);
  container.bind("ChangeAppointment").toHigherOrderFunction(changeAppointmentUseCase, ["AppointmentsService"]);
}
