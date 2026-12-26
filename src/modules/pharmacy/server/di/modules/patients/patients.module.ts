import type { TypedContainer } from "@evyweb/ioctopus";
import { getPharmacyPatientUseCase, getMeUseCase, listPharmacyPatientsUseCase } from "../../../application/patients";
import { PharmacyPatientsGraphqlService } from "../../../infrastructure/patients";
import type { PharmacyRegistry } from "../../types";

export function registerPatientsModule(container: TypedContainer<PharmacyRegistry>) {
  container.bind("PharmacyPatientsService").toClass(PharmacyPatientsGraphqlService, ["GraphQLClient"]);
  container.bind("ListPharmacyPatients").toHigherOrderFunction(listPharmacyPatientsUseCase, ["PharmacyPatientsService"]);
  container.bind("GetPharmacyPatient").toHigherOrderFunction(getPharmacyPatientUseCase, ["PharmacyPatientsService"]);
  container.bind("GetMe").toHigherOrderFunction(getMeUseCase, ["PharmacyPatientsService"]);
}
