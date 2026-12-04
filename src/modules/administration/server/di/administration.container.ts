import "server-only";

import { createContainer } from "@evyweb/ioctopus";
import { graphQLClient, type GraphQLClient } from "@/modules/shared/server/graphql";
import { createOrganizationUseCase, type CreateOrganization } from "../application/organizations/create-organization.usecase";
import { deleteOrganizationUseCase, type DeleteOrganization } from "../application/organizations/delete-organization.usecase";
import { getOrganizationUseCase, type GetOrganization } from "../application/organizations/get-organization.usecase";
import { updateOrganizationUseCase, type UpdateOrganization } from "../application/organizations/update-organization.usecase";
import { listOrganizationsUseCase, type ListOrganizations } from "../application/organizations/list-organizations.usecase";
import { searchEndpointsUseCase, type SearchEndpoints } from "../application/organizations/search-endpoints.usecase";
import type { EndpointsService } from "../domain/endpoints.service";
import { EndpointsGraphqlService } from "../infrastructure/endpoints/endpoints.graphql.service";
import type { OrganizationsService } from "../domain/organizations.service";
import { OrganizationsGraphqlService } from "../infrastructure/organizations/organizations.graphql.service";

/**
 * Everything this module can resolve, by name. Typed: a wrong name or a wrong dependency is a compile
 * error. The container is per module (not one global file listing every resource), so a module can be
 * worked on, tested or moved on its own. Nothing here is per request: services and use cases are
 * stateless, and the actor (token, request id) is passed to each call.
 */
interface AdministrationRegistry {
  GraphQLClient: GraphQLClient;
  OrganizationsService: OrganizationsService;
  EndpointsService: EndpointsService;
  SearchEndpoints: SearchEndpoints;
  ListOrganizations: ListOrganizations;
  CreateOrganization: CreateOrganization;
  GetOrganization: GetOrganization;
  UpdateOrganization: UpdateOrganization;
  DeleteOrganization: DeleteOrganization;
}

const container = createContainer<AdministrationRegistry>();

// Infrastructure: the shared gateway client, and the services built on it.
container.bind("GraphQLClient").toValue(graphQLClient);
container.bind("EndpointsService").toClass(EndpointsGraphqlService, ["GraphQLClient"]);
container.bind("OrganizationsService").toClass(OrganizationsGraphqlService, ["GraphQLClient"]);

// Application: each use case receives the service it needs.
container.bind("SearchEndpoints").toHigherOrderFunction(searchEndpointsUseCase, ["EndpointsService"]);
container.bind("ListOrganizations").toHigherOrderFunction(listOrganizationsUseCase, ["OrganizationsService"]);
container.bind("CreateOrganization").toHigherOrderFunction(createOrganizationUseCase, ["OrganizationsService"]);
container.bind("GetOrganization").toHigherOrderFunction(getOrganizationUseCase, ["OrganizationsService"]);
container.bind("UpdateOrganization").toHigherOrderFunction(updateOrganizationUseCase, ["OrganizationsService"]);
container.bind("DeleteOrganization").toHigherOrderFunction(deleteOrganizationUseCase, ["OrganizationsService"]);

/**
 * Resolve a dependency of this module: `administration("ListOrganizations")`. The signature is the typed
 * part (key in, matching type out); the cast is only because the library's own generic `get` cannot be
 * forwarded through a generic wrapper.
 */
export const administration = <K extends keyof AdministrationRegistry>(key: K): AdministrationRegistry[K] =>
  (container as unknown as { get<T>(key: string): T }).get<AdministrationRegistry[K]>(key);

