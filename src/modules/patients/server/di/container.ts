import "server-only";

import { createContainer } from "@evyweb/ioctopus";
import { graphQLClient } from "@/modules/shared/server/graphql";
import { registerPatientsModule, registerCoveragesModule, registerDocumentReferencesModule, registerMedicalRecordsModule } from "./modules";
import type { PatientsRegistry } from "./types";

/**
 * The module's own container (one per module, never one global file listing every resource, so a module can
 * be worked on, tested or moved on its own). Each resource registers itself in `modules/<resource>`.
 */
const container = createContainer<PatientsRegistry>();

// Infrastructure: the shared gateway client, which every resource's service is built on.
container.bind("GraphQLClient").toValue(graphQLClient);

registerPatientsModule(container);
registerCoveragesModule(container);
registerDocumentReferencesModule(container);
registerMedicalRecordsModule(container);

/**
 * Resolve a dependency of this module: `patients("ListPatients")`. The signature is the typed part (key in,
 * matching type out); the cast is only because the library's own generic `get` cannot be forwarded through a
 * generic wrapper.
 */
export const patients = <K extends keyof PatientsRegistry>(key: K): PatientsRegistry[K] =>
  (container as unknown as { get<T>(key: string): T }).get<PatientsRegistry[K]>(key);
