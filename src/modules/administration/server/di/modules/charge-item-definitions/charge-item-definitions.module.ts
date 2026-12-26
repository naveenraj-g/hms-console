import type { TypedContainer } from "@evyweb/ioctopus";
import {
  listChargeItemDefinitionsUseCase,
  getChargeItemDefinitionUseCase,
  viewChargeItemDefinitionUseCase,
  createChargeItemDefinitionUseCase,
  createChargeItemDefinitionFromJsonUseCase,
  updateChargeItemDefinitionUseCase,
  deleteChargeItemDefinitionUseCase,
  getChargeItemDefinitionDependenciesUseCase,
} from "../../../application/charge-item-definitions";
import { ChargeItemDefinitionsGraphqlService } from "../../../infrastructure/charge-item-definitions";
import type { AdministrationRegistry } from "../../types";

/** ChargeItemDefinitions: the service (built on the gateway client), then each use case. */
export function registerChargeItemDefinitionsModule(container: TypedContainer<AdministrationRegistry>) {
  container.bind("ChargeItemDefinitionsService").toClass(ChargeItemDefinitionsGraphqlService, ["GraphQLClient"]);
  container
    .bind("ListChargeItemDefinitions")
    .toHigherOrderFunction(listChargeItemDefinitionsUseCase, ["ChargeItemDefinitionsService"]);
  container
    .bind("GetChargeItemDefinition")
    .toHigherOrderFunction(getChargeItemDefinitionUseCase, ["ChargeItemDefinitionsService"]);
  container
    .bind("ViewChargeItemDefinition")
    .toHigherOrderFunction(viewChargeItemDefinitionUseCase, ["ChargeItemDefinitionsService"]);
  container
    .bind("CreateChargeItemDefinition")
    .toHigherOrderFunction(createChargeItemDefinitionUseCase, ["ChargeItemDefinitionsService"]);
  container
    .bind("CreateChargeItemDefinitionFromJson")
    .toHigherOrderFunction(createChargeItemDefinitionFromJsonUseCase, ["ChargeItemDefinitionsService"]);
  container
    .bind("UpdateChargeItemDefinition")
    .toHigherOrderFunction(updateChargeItemDefinitionUseCase, ["ChargeItemDefinitionsService"]);
  container
    .bind("DeleteChargeItemDefinition")
    .toHigherOrderFunction(deleteChargeItemDefinitionUseCase, ["ChargeItemDefinitionsService"]);
  container
    .bind("GetChargeItemDefinitionDependencies")
    .toHigherOrderFunction(getChargeItemDefinitionDependenciesUseCase, ["ChargeItemDefinitionsService"]);
}
