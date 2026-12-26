import type { TypedContainer } from "@evyweb/ioctopus";
import {
  listPlanDefinitionsUseCase,
  getPlanDefinitionUseCase,
  viewPlanDefinitionUseCase,
  createPlanDefinitionUseCase,
  createPlanDefinitionFromJsonUseCase,
  updatePlanDefinitionUseCase,
  deletePlanDefinitionUseCase,
} from "../../../application/plan-definitions";
import { PlanDefinitionsGraphqlService } from "../../../infrastructure/plan-definitions";
import type { AdministrationRegistry } from "../../types";

/** PlanDefinitions: the service (built on the gateway client), then each use case. */
export function registerPlanDefinitionsModule(container: TypedContainer<AdministrationRegistry>) {
  container.bind("PlanDefinitionsService").toClass(PlanDefinitionsGraphqlService, ["GraphQLClient"]);
  container.bind("ListPlanDefinitions").toHigherOrderFunction(listPlanDefinitionsUseCase, ["PlanDefinitionsService"]);
  container.bind("GetPlanDefinition").toHigherOrderFunction(getPlanDefinitionUseCase, ["PlanDefinitionsService"]);
  container.bind("ViewPlanDefinition").toHigherOrderFunction(viewPlanDefinitionUseCase, ["PlanDefinitionsService"]);
  container.bind("CreatePlanDefinition").toHigherOrderFunction(createPlanDefinitionUseCase, ["PlanDefinitionsService"]);
  container
    .bind("CreatePlanDefinitionFromJson")
    .toHigherOrderFunction(createPlanDefinitionFromJsonUseCase, ["PlanDefinitionsService"]);
  container.bind("UpdatePlanDefinition").toHigherOrderFunction(updatePlanDefinitionUseCase, ["PlanDefinitionsService"]);
  container.bind("DeletePlanDefinition").toHigherOrderFunction(deletePlanDefinitionUseCase, ["PlanDefinitionsService"]);
}
