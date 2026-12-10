import "server-only";

import { createContainer } from "@evyweb/ioctopus";
import { graphQLClient } from "@/modules/shared/server/graphql";
import { registerAppointmentsModule, registerSchedulesModule, registerSlotsModule } from "./modules";
import type { SchedulingRegistry } from "./types";

/**
 * The module's own container (one per module, never one global file listing every resource, so a module can
 * be worked on, tested or moved on its own). Each resource registers itself in `modules/<resource>`.
 */
const container = createContainer<SchedulingRegistry>();

// Infrastructure: the shared gateway client, which every resource's service is built on.
container.bind("GraphQLClient").toValue(graphQLClient);

registerAppointmentsModule(container);
registerSchedulesModule(container);
registerSlotsModule(container);

/**
 * Resolve a dependency of this module: `scheduling("ListSchedules")`. The signature is the typed part (key in,
 * matching type out); the cast is only because the library's own generic `get` cannot be forwarded through a
 * generic wrapper.
 */
export const scheduling = <K extends keyof SchedulingRegistry>(key: K): SchedulingRegistry[K] =>
  (container as unknown as { get<T>(key: string): T }).get<SchedulingRegistry[K]>(key);
