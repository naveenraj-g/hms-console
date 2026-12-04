import "server-only";

import { createContainer } from "@evyweb/ioctopus";
import { graphQLClient, type GraphQLClient } from "@/modules/shared/server/graphql";
import { listOrganizationsUseCase, type ListOrganizations } from "../application/organizations/list-organizations.usecase";
import { getOrganizationUseCase, type GetOrganization } from "../application/organizations/get-organization.usecase";
import { createOrganizationUseCase, type CreateOrganization } from "../application/organizations/create-organization.usecase";
import { updateOrganizationUseCase, type UpdateOrganization } from "../application/organizations/update-organization.usecase";
import { deleteOrganizationUseCase, type DeleteOrganization } from "../application/organizations/delete-organization.usecase";
import type { OrganizationsService } from "../domain/organizations.service";
import { OrganizationsGraphqlService } from "../infrastructure/organizations/organizations.graphql.service";
import { listLocationsUseCase, type ListLocations } from "../application/locations/list-locations.usecase";
import { getLocationUseCase, type GetLocation } from "../application/locations/get-location.usecase";
import { createLocationUseCase, type CreateLocation } from "../application/locations/create-location.usecase";
import { updateLocationUseCase, type UpdateLocation } from "../application/locations/update-location.usecase";
import { deleteLocationUseCase, type DeleteLocation } from "../application/locations/delete-location.usecase";
import { searchLocationOptionsUseCase, type SearchLocationOptions } from "../application/locations/search-locations.usecase";
import type { LocationsService } from "../domain/locations.service";
import { LocationsGraphqlService } from "../infrastructure/locations/locations.graphql.service";
import { listHealthcareServicesUseCase, type ListHealthcareServices } from "../application/healthcare-services/list-healthcare-services.usecase";
import { getHealthcareServiceUseCase, type GetHealthcareService } from "../application/healthcare-services/get-healthcare-service.usecase";
import { createHealthcareServiceUseCase, type CreateHealthcareService } from "../application/healthcare-services/create-healthcare-service.usecase";
import { updateHealthcareServiceUseCase, type UpdateHealthcareService } from "../application/healthcare-services/update-healthcare-service.usecase";
import { deleteHealthcareServiceUseCase, type DeleteHealthcareService } from "../application/healthcare-services/delete-healthcare-service.usecase";
import type { HealthcareServicesService } from "../domain/healthcare-services.service";
import { HealthcareServicesGraphqlService } from "../infrastructure/healthcare-services/healthcare-services.graphql.service";
import { listEndpointsUseCase, type ListEndpoints } from "../application/endpoints/list-endpoints.usecase";
import { getEndpointUseCase, type GetEndpoint } from "../application/endpoints/get-endpoint.usecase";
import { createEndpointUseCase, type CreateEndpoint } from "../application/endpoints/create-endpoint.usecase";
import { updateEndpointUseCase, type UpdateEndpoint } from "../application/endpoints/update-endpoint.usecase";
import { deleteEndpointUseCase, type DeleteEndpoint } from "../application/endpoints/delete-endpoint.usecase";
import { searchEndpointOptionsUseCase, type SearchEndpointOptions } from "../application/endpoints/search-endpoints.usecase";
import type { EndpointsService } from "../domain/endpoints.service";
import { EndpointsGraphqlService } from "../infrastructure/endpoints/endpoints.graphql.service";
import { listPractitionersUseCase, type ListPractitioners } from "../application/practitioners/list-practitioners.usecase";
import { getPractitionerUseCase, type GetPractitioner } from "../application/practitioners/get-practitioner.usecase";
import { createPractitionerUseCase, type CreatePractitioner } from "../application/practitioners/create-practitioner.usecase";
import { updatePractitionerUseCase, type UpdatePractitioner } from "../application/practitioners/update-practitioner.usecase";
import { deletePractitionerUseCase, type DeletePractitioner } from "../application/practitioners/delete-practitioner.usecase";
import { searchPractitionerOptionsUseCase, type SearchPractitionerOptions } from "../application/practitioners/search-practitioners.usecase";
import type { PractitionersService } from "../domain/practitioners.service";
import { PractitionersGraphqlService } from "../infrastructure/practitioners/practitioners.graphql.service";
import { listPractitionerRolesUseCase, type ListPractitionerRoles } from "../application/practitioner-roles/list-practitioner-roles.usecase";
import { getPractitionerRoleUseCase, type GetPractitionerRole } from "../application/practitioner-roles/get-practitioner-role.usecase";
import { createPractitionerRoleUseCase, type CreatePractitionerRole } from "../application/practitioner-roles/create-practitioner-role.usecase";
import { updatePractitionerRoleUseCase, type UpdatePractitionerRole } from "../application/practitioner-roles/update-practitioner-role.usecase";
import { deletePractitionerRoleUseCase, type DeletePractitionerRole } from "../application/practitioner-roles/delete-practitioner-role.usecase";
import type { PractitionerRolesService } from "../domain/practitioner-roles.service";
import { PractitionerRolesGraphqlService } from "../infrastructure/practitioner-roles/practitioner-roles.graphql.service";

/**
 * Everything this module can resolve, by name. Typed: a wrong name or a wrong dependency is a compile
 * error. The container is per module (not one global file listing every resource), so a module can be
 * worked on, tested or moved on its own. Nothing here is per request: services and use cases are
 * stateless, and the actor (token, request id) is passed to each call.
 */
interface AdministrationRegistry {
  GraphQLClient: GraphQLClient;
  ListOrganizations: ListOrganizations;
  GetOrganization: GetOrganization;
  CreateOrganization: CreateOrganization;
  UpdateOrganization: UpdateOrganization;
  DeleteOrganization: DeleteOrganization;
  OrganizationsService: OrganizationsService;
  ListLocations: ListLocations;
  GetLocation: GetLocation;
  CreateLocation: CreateLocation;
  UpdateLocation: UpdateLocation;
  DeleteLocation: DeleteLocation;
  SearchLocationOptions: SearchLocationOptions;
  LocationsService: LocationsService;
  ListHealthcareServices: ListHealthcareServices;
  GetHealthcareService: GetHealthcareService;
  CreateHealthcareService: CreateHealthcareService;
  UpdateHealthcareService: UpdateHealthcareService;
  DeleteHealthcareService: DeleteHealthcareService;
  HealthcareServicesService: HealthcareServicesService;
  ListEndpoints: ListEndpoints;
  GetEndpoint: GetEndpoint;
  CreateEndpoint: CreateEndpoint;
  UpdateEndpoint: UpdateEndpoint;
  DeleteEndpoint: DeleteEndpoint;
  SearchEndpointOptions: SearchEndpointOptions;
  EndpointsService: EndpointsService;
  ListPractitioners: ListPractitioners;
  GetPractitioner: GetPractitioner;
  CreatePractitioner: CreatePractitioner;
  UpdatePractitioner: UpdatePractitioner;
  DeletePractitioner: DeletePractitioner;
  SearchPractitionerOptions: SearchPractitionerOptions;
  PractitionersService: PractitionersService;
  ListPractitionerRoles: ListPractitionerRoles;
  GetPractitionerRole: GetPractitionerRole;
  CreatePractitionerRole: CreatePractitionerRole;
  UpdatePractitionerRole: UpdatePractitionerRole;
  DeletePractitionerRole: DeletePractitionerRole;
  PractitionerRolesService: PractitionerRolesService;
}

const container = createContainer<AdministrationRegistry>();

// Infrastructure: the shared gateway client, and the services built on it.
container.bind("GraphQLClient").toValue(graphQLClient);

// Each resource: its service (on the gateway client), then its use cases (each receives the service it needs).
container.bind("PractitionerRolesService").toClass(PractitionerRolesGraphqlService, ["GraphQLClient"]);
container.bind("PractitionersService").toClass(PractitionersGraphqlService, ["GraphQLClient"]);
container.bind("EndpointsService").toClass(EndpointsGraphqlService, ["GraphQLClient"]);
container.bind("HealthcareServicesService").toClass(HealthcareServicesGraphqlService, ["GraphQLClient"]);
container.bind("LocationsService").toClass(LocationsGraphqlService, ["GraphQLClient"]);
container.bind("OrganizationsService").toClass(OrganizationsGraphqlService, ["GraphQLClient"]);
container.bind("ListOrganizations").toHigherOrderFunction(listOrganizationsUseCase, ["OrganizationsService"]);
container.bind("GetOrganization").toHigherOrderFunction(getOrganizationUseCase, ["OrganizationsService"]);
container.bind("CreateOrganization").toHigherOrderFunction(createOrganizationUseCase, ["OrganizationsService"]);
container.bind("UpdateOrganization").toHigherOrderFunction(updateOrganizationUseCase, ["OrganizationsService"]);
container.bind("DeleteOrganization").toHigherOrderFunction(deleteOrganizationUseCase, ["OrganizationsService"]);
container.bind("ListLocations").toHigherOrderFunction(listLocationsUseCase, ["LocationsService"]);
container.bind("GetLocation").toHigherOrderFunction(getLocationUseCase, ["LocationsService"]);
container.bind("CreateLocation").toHigherOrderFunction(createLocationUseCase, ["LocationsService"]);
container.bind("UpdateLocation").toHigherOrderFunction(updateLocationUseCase, ["LocationsService"]);
container.bind("DeleteLocation").toHigherOrderFunction(deleteLocationUseCase, ["LocationsService"]);
container.bind("SearchLocationOptions").toHigherOrderFunction(searchLocationOptionsUseCase, ["LocationsService"]);
container.bind("ListHealthcareServices").toHigherOrderFunction(listHealthcareServicesUseCase, ["HealthcareServicesService"]);
container.bind("GetHealthcareService").toHigherOrderFunction(getHealthcareServiceUseCase, ["HealthcareServicesService"]);
container.bind("CreateHealthcareService").toHigherOrderFunction(createHealthcareServiceUseCase, ["HealthcareServicesService"]);
container.bind("UpdateHealthcareService").toHigherOrderFunction(updateHealthcareServiceUseCase, ["HealthcareServicesService"]);
container.bind("DeleteHealthcareService").toHigherOrderFunction(deleteHealthcareServiceUseCase, ["HealthcareServicesService"]);
container.bind("ListEndpoints").toHigherOrderFunction(listEndpointsUseCase, ["EndpointsService"]);
container.bind("GetEndpoint").toHigherOrderFunction(getEndpointUseCase, ["EndpointsService"]);
container.bind("CreateEndpoint").toHigherOrderFunction(createEndpointUseCase, ["EndpointsService"]);
container.bind("UpdateEndpoint").toHigherOrderFunction(updateEndpointUseCase, ["EndpointsService"]);
container.bind("DeleteEndpoint").toHigherOrderFunction(deleteEndpointUseCase, ["EndpointsService"]);
container.bind("SearchEndpointOptions").toHigherOrderFunction(searchEndpointOptionsUseCase, ["EndpointsService"]);
container.bind("ListPractitioners").toHigherOrderFunction(listPractitionersUseCase, ["PractitionersService"]);
container.bind("GetPractitioner").toHigherOrderFunction(getPractitionerUseCase, ["PractitionersService"]);
container.bind("CreatePractitioner").toHigherOrderFunction(createPractitionerUseCase, ["PractitionersService"]);
container.bind("UpdatePractitioner").toHigherOrderFunction(updatePractitionerUseCase, ["PractitionersService"]);
container.bind("DeletePractitioner").toHigherOrderFunction(deletePractitionerUseCase, ["PractitionersService"]);
container.bind("SearchPractitionerOptions").toHigherOrderFunction(searchPractitionerOptionsUseCase, ["PractitionersService"]);
container.bind("ListPractitionerRoles").toHigherOrderFunction(listPractitionerRolesUseCase, ["PractitionerRolesService"]);
container.bind("GetPractitionerRole").toHigherOrderFunction(getPractitionerRoleUseCase, ["PractitionerRolesService"]);
container.bind("CreatePractitionerRole").toHigherOrderFunction(createPractitionerRoleUseCase, ["PractitionerRolesService"]);
container.bind("UpdatePractitionerRole").toHigherOrderFunction(updatePractitionerRoleUseCase, ["PractitionerRolesService"]);
container.bind("DeletePractitionerRole").toHigherOrderFunction(deletePractitionerRoleUseCase, ["PractitionerRolesService"]);

/**
 * Resolve a dependency of this module: `administration("ListOrganizations")`. The signature is the typed
 * part (key in, matching type out); the cast is only because the library's own generic `get` cannot be
 * forwarded through a generic wrapper.
 */
export const administration = <K extends keyof AdministrationRegistry>(key: K): AdministrationRegistry[K] =>
  (container as unknown as { get<T>(key: string): T }).get<AdministrationRegistry[K]>(key);
