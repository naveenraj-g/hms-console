import type { TypedContainer } from "@evyweb/ioctopus";
import {
  listOrganizationsUseCase,
  getOrganizationUseCase,
  createOrganizationUseCase,
  createOrganizationFromJsonUseCase,
  updateOrganizationUseCase,
  deleteOrganizationUseCase,
  viewOrganizationUseCase,
  listOrganizationChildrenUseCase,
  getOrganizationDependenciesUseCase,
  searchOrganizationParentsUseCase,
} from "../../../application/organizations";
import { OrganizationsGraphqlService } from "../../../infrastructure/organizations";
import type { AdministrationRegistry } from "../../types";

/** Organizations: the service (built on the gateway client), then each use case with the service it needs. */
export function registerOrganizationsModule(container: TypedContainer<AdministrationRegistry>) {
  container.bind("OrganizationsService").toClass(OrganizationsGraphqlService, ["GraphQLClient"]);
  container.bind("ListOrganizations").toHigherOrderFunction(listOrganizationsUseCase, ["OrganizationsService"]);
  container.bind("GetOrganization").toHigherOrderFunction(getOrganizationUseCase, ["OrganizationsService"]);
  container.bind("CreateOrganization").toHigherOrderFunction(createOrganizationUseCase, ["OrganizationsService"]);
  container.bind("CreateOrganizationFromJson").toHigherOrderFunction(createOrganizationFromJsonUseCase, ["OrganizationsService"]);
  container.bind("UpdateOrganization").toHigherOrderFunction(updateOrganizationUseCase, ["OrganizationsService"]);
  container.bind("DeleteOrganization").toHigherOrderFunction(deleteOrganizationUseCase, ["OrganizationsService"]);
  container.bind("GetOrganizationDependencies").toHigherOrderFunction(getOrganizationDependenciesUseCase, ["OrganizationsService"]);
  container.bind("ListOrganizationChildren").toHigherOrderFunction(listOrganizationChildrenUseCase, ["OrganizationsService"]);
  container.bind("SearchOrganizationParents").toHigherOrderFunction(searchOrganizationParentsUseCase, ["OrganizationsService"]);
  container.bind("ViewOrganization").toHigherOrderFunction(viewOrganizationUseCase, ["OrganizationsService"]);
}
