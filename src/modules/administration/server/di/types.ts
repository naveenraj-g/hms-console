import type { GraphQLClient } from "@/modules/shared/server/graphql";
import type {
  ListOrganizations,
  GetOrganization,
  CreateOrganization,
  CreateOrganizationFromJson,
  UpdateOrganization,
  DeleteOrganization,
  ViewOrganization,
  ListOrganizationChildren,
  GetOrganizationDependencies,
  SearchOrganizationParents,
} from "../application/organizations";
import type { OrganizationsService } from "../domain/organizations.service";
import type {
  ListLocations,
  GetLocation,
  CreateLocation,
  CreateLocationFromJson,
  UpdateLocation,
  DeleteLocation,
  SearchLocationOptions,
  ViewLocation,
  ListLocationChildren,
  GetLocationDependencies,
  GetLocationContext,
} from "../application/locations";
import type { LocationsService } from "../domain/locations.service";
import type {
  ListHealthcareServices,
  GetHealthcareService,
  CreateHealthcareService,
  CreateHealthcareServiceFromJson,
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
  CreateEndpointFromJson,
  UpdateEndpoint,
  DeleteEndpoint,
  SearchEndpointOptions,
} from "../application/endpoints";
import type { EndpointsService } from "../domain/endpoints.service";
import type {
  ListPractitioners,
  GetPractitioner,
  CreatePractitioner,
  CreatePractitionerFromJson,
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
import type { MembersService } from "@/modules/shared/server/members";
import type { GetPractitionerAccount } from "../application/practitioners";
import type {
  ListPractitionerRoles,
  SearchPractitionerRoleOptions,
  GetPractitionerRole,
  CreatePractitionerRole,
  CreatePractitionerRoleFromJson,
  UpdatePractitionerRole,
  DeletePractitionerRole,
  ViewPractitionerRole,
} from "../application/practitioner-roles";
import type { PractitionerRolesService } from "../domain/practitioner-roles.service";
import type {
  ListObservationDefinitions,
  GetObservationDefinition,
  ViewObservationDefinition,
  CreateObservationDefinition,
  CreateObservationDefinitionFromJson,
  UpdateObservationDefinition,
  DeleteObservationDefinition,
  GetObservationDefinitionDependencies,
} from "../application/observation-definitions";
import type { ObservationDefinitionsService } from "../domain/observation-definitions.service";
import type {
  ListChargeItemDefinitions,
  GetChargeItemDefinition,
  ViewChargeItemDefinition,
  CreateChargeItemDefinition,
  CreateChargeItemDefinitionFromJson,
  UpdateChargeItemDefinition,
  DeleteChargeItemDefinition,
  GetChargeItemDefinitionDependencies,
} from "../application/charge-item-definitions";
import type { ChargeItemDefinitionsService } from "../domain/charge-item-definitions.service";
import type {
  ListSpecimenDefinitions,
  GetSpecimenDefinition,
  ViewSpecimenDefinition,
  CreateSpecimenDefinition,
  CreateSpecimenDefinitionFromJson,
  UpdateSpecimenDefinition,
  DeleteSpecimenDefinition,
  GetSpecimenDefinitionDependencies,
} from "../application/specimen-definitions";
import type { SpecimenDefinitionsService } from "../domain/specimen-definitions.service";
import type {
  ListActivityDefinitions,
  GetActivityDefinition,
  ViewActivityDefinition,
  CreateActivityDefinition,
  CreateActivityDefinitionFromJson,
  UpdateActivityDefinition,
  DeleteActivityDefinition,
  GetActivityDefinitionDependencies,
} from "../application/activity-definitions";
import type { ActivityDefinitionsService } from "../domain/activity-definitions.service";
import type {
  ListPlanDefinitions,
  GetPlanDefinition,
  ViewPlanDefinition,
  CreatePlanDefinition,
  CreatePlanDefinitionFromJson,
  UpdatePlanDefinition,
  DeletePlanDefinition,
} from "../application/plan-definitions";
import type { PlanDefinitionsService } from "../domain/plan-definitions.service";
import type {
  CreateMedication,
  CreateMedicationFromJson,
  DeleteMedication,
  GetMedication,
  ListMedications,
  SearchMedicationOptions,
  UpdateMedication,
  ViewMedication,
} from "../application/medications";
import type { MedicationsService } from "../domain/medications.service";
import type {
  CreateCareTeam,
  CreateCareTeamFromJson,
  DeleteCareTeam,
  GetCareTeam,
  ListCareTeams,
  SearchCareTeamOptions,
  UpdateCareTeam,
  ViewCareTeam,
} from "../application/care-teams";
import type { CareTeamsService } from "../domain/care-teams.service";
import type {
  CreateDeviceDefinition,
  CreateDeviceDefinitionFromJson,
  DeleteDeviceDefinition,
  GetDeviceDefinition,
  ListDeviceDefinitions,
  UpdateDeviceDefinition,
  ViewDeviceDefinition,
  SearchDeviceDefinitionOptions,
} from "../application/device-definitions";
import type { DeviceDefinitionsService } from "../domain/device-definitions.service";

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
  CreateOrganizationFromJson: CreateOrganizationFromJson;
  UpdateOrganization: UpdateOrganization;
  DeleteOrganization: DeleteOrganization;
  ViewOrganization: ViewOrganization;
  ListOrganizationChildren: ListOrganizationChildren;
  GetOrganizationDependencies: GetOrganizationDependencies;
  SearchOrganizationParents: SearchOrganizationParents;
  // Locations
  LocationsService: LocationsService;
  ListLocations: ListLocations;
  GetLocation: GetLocation;
  CreateLocation: CreateLocation;
  CreateLocationFromJson: CreateLocationFromJson;
  UpdateLocation: UpdateLocation;
  DeleteLocation: DeleteLocation;
  ViewLocation: ViewLocation;
  SearchLocationOptions: SearchLocationOptions;
  ListLocationChildren: ListLocationChildren;
  GetLocationDependencies: GetLocationDependencies;
  GetLocationContext: GetLocationContext;
  // HealthcareServices
  HealthcareServicesService: HealthcareServicesService;
  ListHealthcareServices: ListHealthcareServices;
  GetHealthcareService: GetHealthcareService;
  CreateHealthcareService: CreateHealthcareService;
  CreateHealthcareServiceFromJson: CreateHealthcareServiceFromJson;
  UpdateHealthcareService: UpdateHealthcareService;
  DeleteHealthcareService: DeleteHealthcareService;
  ViewHealthcareService: ViewHealthcareService;
  SearchHealthcareServiceOptions: SearchHealthcareServiceOptions;
  // Endpoints
  EndpointsService: EndpointsService;
  ListEndpoints: ListEndpoints;
  GetEndpoint: GetEndpoint;
  CreateEndpoint: CreateEndpoint;
  CreateEndpointFromJson: CreateEndpointFromJson;
  UpdateEndpoint: UpdateEndpoint;
  DeleteEndpoint: DeleteEndpoint;
  SearchEndpointOptions: SearchEndpointOptions;
  // Practitioners
  PractitionersService: PractitionersService;
  MembersService: MembersService;
  GetPractitionerAccount: GetPractitionerAccount;
  ListMyPractitioners: ListMyPractitioners;
  GetPractitionerUserLink: GetPractitionerUserLink;
  LinkPractitionerUser: LinkPractitionerUser;
  UnlinkPractitionerUser: UnlinkPractitionerUser;
  ListPractitioners: ListPractitioners;
  GetPractitioner: GetPractitioner;
  CreatePractitioner: CreatePractitioner;
  CreatePractitionerFromJson: CreatePractitionerFromJson;
  UpdatePractitioner: UpdatePractitioner;
  DeletePractitioner: DeletePractitioner;
  ViewPractitioner: ViewPractitioner;
  SearchPractitionerOptions: SearchPractitionerOptions;
  // PractitionerRoles
  PractitionerRolesService: PractitionerRolesService;
  ListPractitionerRoles: ListPractitionerRoles;
  SearchPractitionerRoleOptions: SearchPractitionerRoleOptions;
  GetPractitionerRole: GetPractitionerRole;
  CreatePractitionerRole: CreatePractitionerRole;
  CreatePractitionerRoleFromJson: CreatePractitionerRoleFromJson;
  UpdatePractitionerRole: UpdatePractitionerRole;
  DeletePractitionerRole: DeletePractitionerRole;
  ViewPractitionerRole: ViewPractitionerRole;
  // ObservationDefinitions
  ObservationDefinitionsService: ObservationDefinitionsService;
  ListObservationDefinitions: ListObservationDefinitions;
  GetObservationDefinition: GetObservationDefinition;
  ViewObservationDefinition: ViewObservationDefinition;
  CreateObservationDefinition: CreateObservationDefinition;
  CreateObservationDefinitionFromJson: CreateObservationDefinitionFromJson;
  UpdateObservationDefinition: UpdateObservationDefinition;
  DeleteObservationDefinition: DeleteObservationDefinition;
  GetObservationDefinitionDependencies: GetObservationDefinitionDependencies;
  // ChargeItemDefinitions
  ChargeItemDefinitionsService: ChargeItemDefinitionsService;
  ListChargeItemDefinitions: ListChargeItemDefinitions;
  GetChargeItemDefinition: GetChargeItemDefinition;
  ViewChargeItemDefinition: ViewChargeItemDefinition;
  CreateChargeItemDefinition: CreateChargeItemDefinition;
  CreateChargeItemDefinitionFromJson: CreateChargeItemDefinitionFromJson;
  UpdateChargeItemDefinition: UpdateChargeItemDefinition;
  DeleteChargeItemDefinition: DeleteChargeItemDefinition;
  GetChargeItemDefinitionDependencies: GetChargeItemDefinitionDependencies;
  // SpecimenDefinitions
  SpecimenDefinitionsService: SpecimenDefinitionsService;
  ListSpecimenDefinitions: ListSpecimenDefinitions;
  GetSpecimenDefinition: GetSpecimenDefinition;
  ViewSpecimenDefinition: ViewSpecimenDefinition;
  CreateSpecimenDefinition: CreateSpecimenDefinition;
  CreateSpecimenDefinitionFromJson: CreateSpecimenDefinitionFromJson;
  UpdateSpecimenDefinition: UpdateSpecimenDefinition;
  DeleteSpecimenDefinition: DeleteSpecimenDefinition;
  GetSpecimenDefinitionDependencies: GetSpecimenDefinitionDependencies;
  // ActivityDefinitions
  ActivityDefinitionsService: ActivityDefinitionsService;
  ListActivityDefinitions: ListActivityDefinitions;
  GetActivityDefinition: GetActivityDefinition;
  ViewActivityDefinition: ViewActivityDefinition;
  CreateActivityDefinition: CreateActivityDefinition;
  CreateActivityDefinitionFromJson: CreateActivityDefinitionFromJson;
  UpdateActivityDefinition: UpdateActivityDefinition;
  DeleteActivityDefinition: DeleteActivityDefinition;
  GetActivityDefinitionDependencies: GetActivityDefinitionDependencies;
  // PlanDefinitions
  PlanDefinitionsService: PlanDefinitionsService;
  ListPlanDefinitions: ListPlanDefinitions;
  GetPlanDefinition: GetPlanDefinition;
  ViewPlanDefinition: ViewPlanDefinition;
  CreatePlanDefinition: CreatePlanDefinition;
  CreatePlanDefinitionFromJson: CreatePlanDefinitionFromJson;
  UpdatePlanDefinition: UpdatePlanDefinition;
  DeletePlanDefinition: DeletePlanDefinition;
  // Medications
  MedicationsService: MedicationsService;
  ListMedications: ListMedications;
  SearchMedicationOptions: SearchMedicationOptions;
  GetMedication: GetMedication;
  ViewMedication: ViewMedication;
  CreateMedication: CreateMedication;
  CreateMedicationFromJson: CreateMedicationFromJson;
  UpdateMedication: UpdateMedication;
  DeleteMedication: DeleteMedication;
  // CareTeams
  CareTeamsService: CareTeamsService;
  ListCareTeams: ListCareTeams;
  SearchCareTeamOptions: SearchCareTeamOptions;
  GetCareTeam: GetCareTeam;
  ViewCareTeam: ViewCareTeam;
  CreateCareTeam: CreateCareTeam;
  CreateCareTeamFromJson: CreateCareTeamFromJson;
  UpdateCareTeam: UpdateCareTeam;
  DeleteCareTeam: DeleteCareTeam;
  // DeviceDefinitions
  DeviceDefinitionsService: DeviceDefinitionsService;
  ListDeviceDefinitions: ListDeviceDefinitions;
  SearchDeviceDefinitionOptions: SearchDeviceDefinitionOptions;
  GetDeviceDefinition: GetDeviceDefinition;
  ViewDeviceDefinition: ViewDeviceDefinition;
  CreateDeviceDefinition: CreateDeviceDefinition;
  CreateDeviceDefinitionFromJson: CreateDeviceDefinitionFromJson;
  UpdateDeviceDefinition: UpdateDeviceDefinition;
  DeleteDeviceDefinition: DeleteDeviceDefinition;
}
