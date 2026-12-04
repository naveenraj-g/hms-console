import "server-only";

import { createContainer } from "@evyweb/ioctopus";
import { graphQLClient, type GraphQLClient } from "@/modules/shared/server/graphql";
import { createHealthcareServiceUseCase, type CreateHealthcareService } from "../application/healthcare-services/create-healthcare-service.usecase";
import { deleteHealthcareServiceUseCase, type DeleteHealthcareService } from "../application/healthcare-services/delete-healthcare-service.usecase";
import { getHealthcareServiceUseCase, type GetHealthcareService } from "../application/healthcare-services/get-healthcare-service.usecase";
import { listHealthcareServicesUseCase, type ListHealthcareServices } from "../application/healthcare-services/list-healthcare-services.usecase";
import { updateHealthcareServiceUseCase, type UpdateHealthcareService } from "../application/healthcare-services/update-healthcare-service.usecase";
import type { HealthcareServicesService } from "../domain/healthcare-services.service";
import { HealthcareServicesGraphqlService } from "../infrastructure/healthcare-services/healthcare-services.graphql.service";
import { createLocationUseCase, type CreateLocation } from "../application/locations/create-location.usecase";
import { deleteLocationUseCase, type DeleteLocation } from "../application/locations/delete-location.usecase";
import { getLocationUseCase, type GetLocation } from "../application/locations/get-location.usecase";
import { listLocationsUseCase, type ListLocations } from "../application/locations/list-locations.usecase";
import { searchLocationOptionsUseCase, type SearchLocationOptions } from "../application/locations/search-locations.usecase";
import { updateLocationUseCase, type UpdateLocation } from "../application/locations/update-location.usecase";
import type { LocationsService } from "../domain/locations.service";
import { LocationsGraphqlService } from "../infrastructure/locations/locations.graphql.service";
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
  LocationsService: LocationsService;
  ListLocations: ListLocations;
  GetLocation: GetLocation;
  CreateLocation: CreateLocation;
  UpdateLocation: UpdateLocation;
  DeleteLocation: DeleteLocation;
  SearchLocationOptions: SearchLocationOptions;
  HealthcareServicesService: HealthcareServicesService;
  ListHealthcareServices: ListHealthcareServices;
  GetHealthcareService: GetHealthcareService;
  CreateHealthcareService: CreateHealthcareService;
  UpdateHealthcareService: UpdateHealthcareService;
  DeleteHealthcareService: DeleteHealthcareService;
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

// Locations
container.bind("LocationsService").toClass(LocationsGraphqlService, ["GraphQLClient"]);
container.bind("ListLocations").toHigherOrderFunction(listLocationsUseCase, ["LocationsService"]);
container.bind("GetLocation").toHigherOrderFunction(getLocationUseCase, ["LocationsService"]);
container.bind("CreateLocation").toHigherOrderFunction(createLocationUseCase, ["LocationsService"]);
container.bind("UpdateLocation").toHigherOrderFunction(updateLocationUseCase, ["LocationsService"]);
container.bind("DeleteLocation").toHigherOrderFunction(deleteLocationUseCase, ["LocationsService"]);
container.bind("SearchLocationOptions").toHigherOrderFunction(searchLocationOptionsUseCase, ["LocationsService"]);

// Healthcare services
container.bind("HealthcareServicesService").toClass(HealthcareServicesGraphqlService, ["GraphQLClient"]);
container.bind("ListHealthcareServices").toHigherOrderFunction(listHealthcareServicesUseCase, ["HealthcareServicesService"]);
container.bind("GetHealthcareService").toHigherOrderFunction(getHealthcareServiceUseCase, ["HealthcareServicesService"]);
container.bind("CreateHealthcareService").toHigherOrderFunction(createHealthcareServiceUseCase, ["HealthcareServicesService"]);
container.bind("UpdateHealthcareService").toHigherOrderFunction(updateHealthcareServiceUseCase, ["HealthcareServicesService"]);
container.bind("DeleteHealthcareService").toHigherOrderFunction(deleteHealthcareServiceUseCase, ["HealthcareServicesService"]);

/**
 * Resolve a dependency of this module: `administration("ListOrganizations")`. The signature is the typed
 * part (key in, matching type out); the cast is only because the library's own generic `get` cannot be
 * forwarded through a generic wrapper.
 */
export const administration = <K extends keyof AdministrationRegistry>(key: K): AdministrationRegistry[K] =>
  (container as unknown as { get<T>(key: string): T }).get<AdministrationRegistry[K]>(key);

