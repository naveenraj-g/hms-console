import type { TypedContainer } from "@evyweb/ioctopus";
import {
  cancelAdmissionUseCase,
  createAdmissionUseCase,
  dischargeAdmissionUseCase,
  listInHospitalUseCase,
  listPatientAdmissionsUseCase,
  listPlannedAdmissionsUseCase,
  startAdmissionUseCase,
  transferAdmissionUseCase,
  viewAdmissionUseCase,
} from "../../../application/admissions";
import { InpatientAdmissionsGraphqlService } from "../../../infrastructure/admissions";
import type { InpatientRegistry } from "../../types";

export function registerAdmissionsModule(container: TypedContainer<InpatientRegistry>) {
  container.bind("InpatientAdmissionsService").toClass(InpatientAdmissionsGraphqlService, ["GraphQLClient"]);
  container.bind("ListPatientAdmissions").toHigherOrderFunction(listPatientAdmissionsUseCase, ["InpatientAdmissionsService"]);
  container.bind("ListPlannedAdmissions").toHigherOrderFunction(listPlannedAdmissionsUseCase, ["InpatientAdmissionsService"]);
  container.bind("ListInHospital").toHigherOrderFunction(listInHospitalUseCase, ["InpatientAdmissionsService"]);
  container.bind("CreateAdmission").toHigherOrderFunction(createAdmissionUseCase, ["InpatientAdmissionsService"]);
  container.bind("ViewAdmission").toHigherOrderFunction(viewAdmissionUseCase, ["InpatientAdmissionsService"]);
  container.bind("TransferAdmission").toHigherOrderFunction(transferAdmissionUseCase, ["InpatientAdmissionsService"]);
  container.bind("StartAdmission").toHigherOrderFunction(startAdmissionUseCase, ["InpatientAdmissionsService"]);
  container.bind("CancelAdmission").toHigherOrderFunction(cancelAdmissionUseCase, ["InpatientAdmissionsService"]);
  container.bind("DischargeAdmission").toHigherOrderFunction(dischargeAdmissionUseCase, ["InpatientAdmissionsService"]);
}
