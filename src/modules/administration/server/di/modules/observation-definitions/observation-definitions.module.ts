import type { TypedContainer } from "@evyweb/ioctopus";
import {
  listObservationDefinitionsUseCase,
  getObservationDefinitionUseCase,
  viewObservationDefinitionUseCase,
  createObservationDefinitionUseCase,
  createObservationDefinitionFromJsonUseCase,
  updateObservationDefinitionUseCase,
  deleteObservationDefinitionUseCase,
  getObservationDefinitionDependenciesUseCase,
} from "../../../application/observation-definitions";
import { ObservationDefinitionsGraphqlService } from "../../../infrastructure/observation-definitions";
import type { AdministrationRegistry } from "../../types";

/** ObservationDefinitions: the service (built on the gateway client), then each use case. */
export function registerObservationDefinitionsModule(container: TypedContainer<AdministrationRegistry>) {
  container.bind("ObservationDefinitionsService").toClass(ObservationDefinitionsGraphqlService, ["GraphQLClient"]);
  container
    .bind("ListObservationDefinitions")
    .toHigherOrderFunction(listObservationDefinitionsUseCase, ["ObservationDefinitionsService"]);
  container
    .bind("GetObservationDefinition")
    .toHigherOrderFunction(getObservationDefinitionUseCase, ["ObservationDefinitionsService"]);
  container
    .bind("ViewObservationDefinition")
    .toHigherOrderFunction(viewObservationDefinitionUseCase, ["ObservationDefinitionsService"]);
  container
    .bind("CreateObservationDefinition")
    .toHigherOrderFunction(createObservationDefinitionUseCase, ["ObservationDefinitionsService"]);
  container
    .bind("CreateObservationDefinitionFromJson")
    .toHigherOrderFunction(createObservationDefinitionFromJsonUseCase, ["ObservationDefinitionsService"]);
  container
    .bind("UpdateObservationDefinition")
    .toHigherOrderFunction(updateObservationDefinitionUseCase, ["ObservationDefinitionsService"]);
  container
    .bind("DeleteObservationDefinition")
    .toHigherOrderFunction(deleteObservationDefinitionUseCase, ["ObservationDefinitionsService"]);
  container
    .bind("GetObservationDefinitionDependencies")
    .toHigherOrderFunction(getObservationDefinitionDependenciesUseCase, ["ObservationDefinitionsService"]);
}
