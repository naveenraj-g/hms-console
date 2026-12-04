import type { GraphQLClient } from "@/modules/shared/server/graphql";
import type {
  ListOrganizations,
  GetOrganization,
  CreateOrganization,
  UpdateOrganization,
  DeleteOrganization,
  ViewOrganization,
} from "../application/organizations";
import type { OrganizationsService } from "../domain/organizations.service";
import type {
  ListLocations,
  GetLocation,
  CreateLocation,
  UpdateLocation,
  DeleteLocation,
  SearchLocationOptions,
  ViewLocation,
} from "../application/locations";
import type { LocationsService } from "../domain/locations.service";
import type {
  ListHealthcareServices,
  GetHealthcareService,
  CreateHealthcareService,
  UpdateHealthcareService,
  DeleteHealthcareService,
  SearchHealthcareServiceOptions,
  ViewHealthcareService,
} from "../application/healthcare-services";
import type { HealthcareServicesService } from "../domain/healthcare-services.service";
import type {
  ListEndpoints,
  GetEndpoint,
  CreateEndpoint,
  UpdateEndpoint,
  DeleteEndpoint,
  SearchEndpointOptions,
} from "../application/endpoints";
import type { EndpointsService } from "../domain/endpoints.service";
import type {
  ListPractitioners,
  GetPractitioner,
  CreatePractitioner,
  UpdatePractitioner,
  DeletePractitioner,
  SearchPractitionerOptions,
  ViewPractitioner,
  ListMyPractitioners,
  GetPractitionerUserLink,
  LinkPractitionerUser,
  UnlinkPractitionerUser,
} from "../application/practitioners";
import type { PractitionersService } from "../domain/practitioners.service";
import type {
  ListPractitionerRoles,
  GetPractitionerRole,
  CreatePractitionerRole,
  UpdatePractitionerRole,
  DeletePractitionerRole,
  ViewPractitionerRole,
} from "../application/practitioner-roles";
import type { PractitionerRolesService } from "../domain/practitioner-roles.service";

/**
 * Everything this module can resolve, by name. Typed: a wrong name or a wrong dependency is a compile
 * error. Nothing here is per request: services and use cases are stateless, and the actor (token, request
 * id) is passed to each call.
 */
export interface AdministrationRegistry {
  GraphQLClient: GraphQLClient;
  // Organizations
  OrganizationsService: OrganizationsService;
  ListOrganizations: ListOrganizations;
  GetOrganization: GetOrganization;
  CreateOrganization: CreateOrganization;
  UpdateOrganization: UpdateOrganization;
  DeleteOrganization: DeleteOrganization;
  ViewOrganization: ViewOrganization;
  // Locations
  LocationsService: LocationsService;
  ListLocations: ListLocations;
  GetLocation: GetLocation;
  CreateLocation: CreateLocation;
  UpdateLocation: UpdateLocation;
  DeleteLocation: DeleteLocation;
  ViewLocation: ViewLocation;
  SearchLocationOptions: SearchLocationOptions;
  // HealthcareServices
  HealthcareServicesService: HealthcareServicesService;
  ListHealthcareServices: ListHealthcareServices;
  GetHealthcareService: GetHealthcareService;
  CreateHealthcareService: CreateHealthcareService;
  UpdateHealthcareService: UpdateHealthcareService;
  DeleteHealthcareService: DeleteHealthcareService;
  ViewHealthcareService: ViewHealthcareService;
  SearchHealthcareServiceOptions: SearchHealthcareServiceOptions;
  // Endpoints
  EndpointsService: EndpointsService;
  ListEndpoints: ListEndpoints;
  GetEndpoint: GetEndpoint;
  CreateEndpoint: CreateEndpoint;
  UpdateEndpoint: UpdateEndpoint;
  DeleteEndpoint: DeleteEndpoint;
  SearchEndpointOptions: SearchEndpointOptions;
  // Practitioners
  PractitionersService: PractitionersService;
  ListMyPractitioners: ListMyPractitioners;
  GetPractitionerUserLink: GetPractitionerUserLink;
  LinkPractitionerUser: LinkPractitionerUser;
  UnlinkPractitionerUser: UnlinkPractitionerUser;
  ListPractitioners: ListPractitioners;
  GetPractitioner: GetPractitioner;
  CreatePractitioner: CreatePractitioner;
  UpdatePractitioner: UpdatePractitioner;
  DeletePractitioner: DeletePractitioner;
  ViewPractitioner: ViewPractitioner;
  SearchPractitionerOptions: SearchPractitionerOptions;
  // PractitionerRoles
  PractitionerRolesService: PractitionerRolesService;
  ListPractitionerRoles: ListPractitionerRoles;
  GetPractitionerRole: GetPractitionerRole;
  CreatePractitionerRole: CreatePractitionerRole;
  UpdatePractitionerRole: UpdatePractitionerRole;
  DeletePractitionerRole: DeletePractitionerRole;
  ViewPractitionerRole: ViewPractitionerRole;
}
