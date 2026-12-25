import type { TypedContainer } from "@evyweb/ioctopus";
import {
  listSpecimenDefinitionsUseCase,
  getSpecimenDefinitionUseCase,
  viewSpecimenDefinitionUseCase,
  createSpecimenDefinitionUseCase,
  createSpecimenDefinitionFromJsonUseCase,
  updateSpecimenDefinitionUseCase,
  deleteSpecimenDefinitionUseCase,
  getSpecimenDefinitionDependenciesUseCase,
} from "../../../application/specimen-definitions";
import { SpecimenDefinitionsGraphqlService } from "../../../infrastructure/specimen-definitions";
import type { AdministrationRegistry } from "../../types";

/** SpecimenDefinitions: the service (built on the gateway client), then each use case. */
export function registerSpecimenDefinitionsModule(container: TypedContainer<AdministrationRegistry>) {
  container.bind("SpecimenDefinitionsService").toClass(SpecimenDefinitionsGraphqlService, ["GraphQLClient"]);
  container
    .bind("ListSpecimenDefinitions")
    .toHigherOrderFunction(listSpecimenDefinitionsUseCase, ["SpecimenDefinitionsService"]);
  container
    .bind("GetSpecimenDefinition")
    .toHigherOrderFunction(getSpecimenDefinitionUseCase, ["SpecimenDefinitionsService"]);
  container
    .bind("ViewSpecimenDefinition")
    .toHigherOrderFunction(viewSpecimenDefinitionUseCase, ["SpecimenDefinitionsService"]);
  container
    .bind("CreateSpecimenDefinition")
    .toHigherOrderFunction(createSpecimenDefinitionUseCase, ["SpecimenDefinitionsService"]);
  container
    .bind("CreateSpecimenDefinitionFromJson")
    .toHigherOrderFunction(createSpecimenDefinitionFromJsonUseCase, ["SpecimenDefinitionsService"]);
  container
    .bind("UpdateSpecimenDefinition")
    .toHigherOrderFunction(updateSpecimenDefinitionUseCase, ["SpecimenDefinitionsService"]);
  container
    .bind("DeleteSpecimenDefinition")
    .toHigherOrderFunction(deleteSpecimenDefinitionUseCase, ["SpecimenDefinitionsService"]);
  container
    .bind("GetSpecimenDefinitionDependencies")
    .toHigherOrderFunction(getSpecimenDefinitionDependenciesUseCase, ["SpecimenDefinitionsService"]);
}

