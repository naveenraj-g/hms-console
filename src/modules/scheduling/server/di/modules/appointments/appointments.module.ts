import type { TypedContainer } from "@evyweb/ioctopus";
import { bookWalkInUseCase, changeAppointmentUseCase, listAppointmentsUseCase, listDoctorsUseCase, viewAppointmentUseCase } from "../../../application/appointments";
import { AppointmentsGraphqlService } from "../../../infrastructure/appointments";
import { DoctorsGraphqlService } from "../../../infrastructure/doctors";
import { ReferralsGraphqlService } from "../../../infrastructure/referrals";
import type { SchedulingRegistry } from "../../types";

/** Appointments and the doctors to book: the services (built on the gateway client), then each use case. */
export function registerAppointmentsModule(container: TypedContainer<SchedulingRegistry>) {
  container.bind("AppointmentsService").toClass(AppointmentsGraphqlService, ["GraphQLClient"]);
  container.bind("DoctorsService").toClass(DoctorsGraphqlService, ["GraphQLClient"]);
  container.bind("ReferralsService").toClass(ReferralsGraphqlService, ["GraphQLClient"]);
  container.bind("ListAppointments").toHigherOrderFunction(listAppointmentsUseCase, ["AppointmentsService"]);
  container.bind("ListDoctors").toHigherOrderFunction(listDoctorsUseCase, ["DoctorsService"]);
  container.bind("BookWalkIn").toHigherOrderFunction(bookWalkInUseCase, ["AppointmentsService", "DoctorsService", "ReferralsService"]);
  container.bind("ViewAppointment").toHigherOrderFunction(viewAppointmentUseCase, ["AppointmentsService"]);
  container.bind("ChangeAppointment").toHigherOrderFunction(changeAppointmentUseCase, ["AppointmentsService"]);
}
