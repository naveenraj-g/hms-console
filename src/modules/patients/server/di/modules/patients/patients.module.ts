import { MembersIamService } from "@/modules/shared/server/members";
import type { TypedContainer } from "@evyweb/ioctopus";
import {
  listPatientsUseCase,
  getPatientUseCase,
  createPatientUseCase,
  createPatientFromJsonUseCase,
  updatePatientUseCase,
  deletePatientUseCase,
  viewPatientUseCase,
  searchPatientOptionsUseCase,
  listMyPatientsUseCase,
  createMyPatientUseCase,
  getPatientAccountUseCase,
  getPatientUserLinkUseCase,
  linkPatientUserUseCase,
  unlinkPatientUserUseCase,
} from "../../../application/patients";
import { PatientsGraphqlService } from "../../../infrastructure/patients";
import type { PatientsRegistry } from "../../types";

/** Patients: the service (built on the gateway client), then each use case with the service it needs. */
export function registerPatientsModule(container: TypedContainer<PatientsRegistry>) {
  container.bind("PatientsService").toClass(PatientsGraphqlService, ["GraphQLClient"]);
  container.bind("ListPatients").toHigherOrderFunction(listPatientsUseCase, ["PatientsService"]);
  container.bind("GetPatient").toHigherOrderFunction(getPatientUseCase, ["PatientsService"]);
  container.bind("CreatePatient").toHigherOrderFunction(createPatientUseCase, ["PatientsService"]);
  container.bind("CreatePatientFromJson").toHigherOrderFunction(createPatientFromJsonUseCase, ["PatientsService"]);
  container.bind("UpdatePatient").toHigherOrderFunction(updatePatientUseCase, ["PatientsService"]);
  container.bind("DeletePatient").toHigherOrderFunction(deletePatientUseCase, ["PatientsService"]);
  container.bind("SearchPatientOptions").toHigherOrderFunction(searchPatientOptionsUseCase, ["PatientsService"]);
  container.bind("ListMyPatients").toHigherOrderFunction(listMyPatientsUseCase, ["PatientsService"]);
  container.bind("CreateMyPatient").toHigherOrderFunction(createMyPatientUseCase, ["PatientsService"]);
  container.bind("GetPatientUserLink").toHigherOrderFunction(getPatientUserLinkUseCase, ["PatientsService"]);
  container.bind("MembersService").toClass(MembersIamService);
  container.bind("GetPatientAccount").toHigherOrderFunction(getPatientAccountUseCase, ["PatientsService", "MembersService"]);
  container.bind("LinkPatientUser").toHigherOrderFunction(linkPatientUserUseCase, ["PatientsService", "MembersService"]);
  container.bind("UnlinkPatientUser").toHigherOrderFunction(unlinkPatientUserUseCase, ["PatientsService"]);
  container.bind("ViewPatient").toHigherOrderFunction(viewPatientUseCase, ["PatientsService"]);
}
