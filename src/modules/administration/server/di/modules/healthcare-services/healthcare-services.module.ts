import type { TypedContainer } from "@evyweb/ioctopus";
import {
  listHealthcareServicesUseCase,
  getHealthcareServiceUseCase,
  createHealthcareServiceUseCase,
  createHealthcareServiceFromJsonUseCase,
  updateHealthcareServiceUseCase,
  deleteHealthcareServiceUseCase,
  viewHealthcareServiceUseCase,
  searchHealthcareServiceOptionsUseCase,
} from "../../../application/healthcare-services";
import { HealthcareServicesGraphqlService } from "../../../infrastructure/healthcare-services";
import type { AdministrationRegistry } from "../../types";

/** HealthcareServices: the service (built on the gateway client), then each use case with the service it needs. */
export function registerHealthcareServicesModule(container: TypedContainer<AdministrationRegistry>) {
  container.bind("HealthcareServicesService").toClass(HealthcareServicesGraphqlService, ["GraphQLClient"]);
  container.bind("ListHealthcareServices").toHigherOrderFunction(listHealthcareServicesUseCase, ["HealthcareServicesService"]);
  container.bind("GetHealthcareService").toHigherOrderFunction(getHealthcareServiceUseCase, ["HealthcareServicesService"]);
  container.bind("CreateHealthcareService").toHigherOrderFunction(createHealthcareServiceUseCase, ["HealthcareServicesService"]);
  container.bind("CreateHealthcareServiceFromJson").toHigherOrderFunction(createHealthcareServiceFromJsonUseCase, ["HealthcareServicesService"]);
  container.bind("UpdateHealthcareService").toHigherOrderFunction(updateHealthcareServiceUseCase, ["HealthcareServicesService"]);
  container.bind("DeleteHealthcareService").toHigherOrderFunction(deleteHealthcareServiceUseCase, ["HealthcareServicesService"]);
  container.bind("SearchHealthcareServiceOptions").toHigherOrderFunction(searchHealthcareServiceOptionsUseCase, ["HealthcareServicesService"]);
  container.bind("ViewHealthcareService").toHigherOrderFunction(viewHealthcareServiceUseCase, ["HealthcareServicesService"]);
}
