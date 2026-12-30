import type { TypedContainer } from "@evyweb/ioctopus";
import { getInpatientPatientUseCase, getMeUseCase, listInpatientPatientsUseCase } from "../../../application/patients";
import { InpatientPatientsGraphqlService } from "../../../infrastructure/patients";
import type { InpatientRegistry } from "../../types";

export function registerPatientsModule(container: TypedContainer<InpatientRegistry>) {
  container.bind("InpatientPatientsService").toClass(InpatientPatientsGraphqlService, ["GraphQLClient"]);
  container.bind("ListInpatientPatients").toHigherOrderFunction(listInpatientPatientsUseCase, ["InpatientPatientsService"]);
  container.bind("GetInpatientPatient").toHigherOrderFunction(getInpatientPatientUseCase, ["InpatientPatientsService"]);
  container.bind("GetMe").toHigherOrderFunction(getMeUseCase, ["InpatientPatientsService"]);
}
