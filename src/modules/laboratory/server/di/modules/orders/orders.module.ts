import type { TypedContainer } from "@evyweb/ioctopus";
import { getMeUseCase, listPatientOrdersUseCase, listPathologyOrdersUseCase, respondToOrderUseCase } from "../../../application/orders";
import { LabOrdersGraphqlService } from "../../../infrastructure/orders";
import type { LaboratoryRegistry } from "../../types";

export function registerOrdersModule(container: TypedContainer<LaboratoryRegistry>) {
  container.bind("LabOrdersService").toClass(LabOrdersGraphqlService, ["GraphQLClient"]);
  container.bind("ListPathologyOrders").toHigherOrderFunction(listPathologyOrdersUseCase, ["LabOrdersService"]);
  container.bind("ListPatientOrders").toHigherOrderFunction(listPatientOrdersUseCase, ["LabOrdersService"]);
  container.bind("GetMe").toHigherOrderFunction(getMeUseCase, ["LabOrdersService"]);
  container.bind("RespondToOrder").toHigherOrderFunction(respondToOrderUseCase, ["LabOrdersService"]);
}
