import type { TypedContainer } from "@evyweb/ioctopus";
import { getLabPatientUseCase, listLabPatientsUseCase } from "../../../application/patients";
import { LabPatientsGraphqlService } from "../../../infrastructure/patients";
import type { LaboratoryRegistry } from "../../types";

export function registerPatientsModule(container: TypedContainer<LaboratoryRegistry>) {
  container.bind("LabPatientsService").toClass(LabPatientsGraphqlService, ["GraphQLClient"]);
  container.bind("ListLabPatients").toHigherOrderFunction(listLabPatientsUseCase, ["LabPatientsService"]);
  container.bind("GetLabPatient").toHigherOrderFunction(getLabPatientUseCase, ["LabPatientsService"]);
}
