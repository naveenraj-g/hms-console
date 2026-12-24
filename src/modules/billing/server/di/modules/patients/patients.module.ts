import type { TypedContainer } from "@evyweb/ioctopus";
import { getBillingPatientUseCase, getMeUseCase, listBillingPatientsUseCase } from "../../../application/patients";
import { BillingPatientsGraphqlService } from "../../../infrastructure/patients";
import type { BillingRegistry } from "../../types";

export function registerPatientsModule(container: TypedContainer<BillingRegistry>) {
  container.bind("BillingPatientsService").toClass(BillingPatientsGraphqlService, ["GraphQLClient"]);
  container.bind("ListBillingPatients").toHigherOrderFunction(listBillingPatientsUseCase, ["BillingPatientsService"]);
  container.bind("GetBillingPatient").toHigherOrderFunction(getBillingPatientUseCase, ["BillingPatientsService"]);
  container.bind("GetMe").toHigherOrderFunction(getMeUseCase, ["BillingPatientsService"]);
}
