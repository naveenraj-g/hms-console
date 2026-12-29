import "server-only";

import { createContainer } from "@evyweb/ioctopus";
import { graphQLClient } from "@/modules/shared/server/graphql";
import {
  registerOrganizationsModule,
  registerLocationsModule,
  registerHealthcareServicesModule,
  registerEndpointsModule,
  registerPractitionersModule,
  registerPractitionerRolesModule,
  registerObservationDefinitionsModule,
  registerChargeItemDefinitionsModule,
  registerSpecimenDefinitionsModule,
  registerActivityDefinitionsModule,
  registerPlanDefinitionsModule,
  registerMedicationsModule,
  registerCareTeamsModule,
  registerDeviceDefinitionsModule,
} from "./modules";
import type { AdministrationRegistry } from "./types";

/**
 * The module's own container (one per module, never one global file listing every resource, so a module can
 * be worked on, tested or moved on its own). Each resource registers itself in `modules/<resource>`.
 */
const container = createContainer<AdministrationRegistry>();

// Infrastructure: the shared gateway client, which every resource's service is built on.
container.bind("GraphQLClient").toValue(graphQLClient);

registerOrganizationsModule(container);
registerLocationsModule(container);
registerHealthcareServicesModule(container);
registerEndpointsModule(container);
registerPractitionersModule(container);
registerPractitionerRolesModule(container);
registerObservationDefinitionsModule(container);
registerChargeItemDefinitionsModule(container);
registerSpecimenDefinitionsModule(container);
registerActivityDefinitionsModule(container);
registerPlanDefinitionsModule(container);
registerMedicationsModule(container);
registerCareTeamsModule(container);
registerDeviceDefinitionsModule(container);

/**
 * Resolve a dependency of this module: `administration("ListOrganizations")`. The signature is the typed part (key in,
 * matching type out); the cast is only because the library's own generic `get` cannot be forwarded through a
 * generic wrapper.
 */
export const administration = <K extends keyof AdministrationRegistry>(key: K): AdministrationRegistry[K] =>
  (container as unknown as { get<T>(key: string): T }).get<AdministrationRegistry[K]>(key);
