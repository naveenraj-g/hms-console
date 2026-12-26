import type { TypedContainer } from "@evyweb/ioctopus";
import {
  listActivityDefinitionsUseCase,
  getActivityDefinitionUseCase,
  viewActivityDefinitionUseCase,
  createActivityDefinitionUseCase,
  createActivityDefinitionFromJsonUseCase,
  updateActivityDefinitionUseCase,
  deleteActivityDefinitionUseCase,
  getActivityDefinitionDependenciesUseCase,
} from "../../../application/activity-definitions";
import { ActivityDefinitionsGraphqlService } from "../../../infrastructure/activity-definitions";
import type { AdministrationRegistry } from "../../types";

/** ActivityDefinitions: the service (built on the gateway client), then each use case. */
export function registerActivityDefinitionsModule(container: TypedContainer<AdministrationRegistry>) {
  container.bind("ActivityDefinitionsService").toClass(ActivityDefinitionsGraphqlService, ["GraphQLClient"]);
  container
    .bind("ListActivityDefinitions")
    .toHigherOrderFunction(listActivityDefinitionsUseCase, ["ActivityDefinitionsService"]);
  container
    .bind("GetActivityDefinition")
    .toHigherOrderFunction(getActivityDefinitionUseCase, ["ActivityDefinitionsService"]);
  container
    .bind("ViewActivityDefinition")
    .toHigherOrderFunction(viewActivityDefinitionUseCase, ["ActivityDefinitionsService"]);
  container
    .bind("CreateActivityDefinition")
    .toHigherOrderFunction(createActivityDefinitionUseCase, ["ActivityDefinitionsService"]);
  container
    .bind("CreateActivityDefinitionFromJson")
    .toHigherOrderFunction(createActivityDefinitionFromJsonUseCase, ["ActivityDefinitionsService"]);
  container
    .bind("UpdateActivityDefinition")
    .toHigherOrderFunction(updateActivityDefinitionUseCase, ["ActivityDefinitionsService"]);
  container
    .bind("DeleteActivityDefinition")
    .toHigherOrderFunction(deleteActivityDefinitionUseCase, ["ActivityDefinitionsService"]);
  container
    .bind("GetActivityDefinitionDependencies")
    .toHigherOrderFunction(getActivityDefinitionDependenciesUseCase, ["ActivityDefinitionsService"]);
}
