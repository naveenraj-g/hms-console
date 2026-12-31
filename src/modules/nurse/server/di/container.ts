import "server-only";

import { createContainer } from "@evyweb/ioctopus";
import { graphQLClient } from "@/modules/shared/server/graphql";
import { registerLifestyleModule, registerMarModule, registerStayChartModule, registerVisitsModule, registerVitalsModule } from "./modules";
import type { NurseRegistry } from "./types";

/** The module's own container (one per module). Each resource registers itself in `modules/<resource>`. */
const container = createContainer<NurseRegistry>();

container.bind("GraphQLClient").toValue(graphQLClient);
registerVisitsModule(container);
registerVitalsModule(container);
registerLifestyleModule(container);
registerStayChartModule(container);
registerMarModule(container);

export const nurse = <K extends keyof NurseRegistry>(key: K): NurseRegistry[K] => (container as unknown as { get<T>(key: string): T }).get<NurseRegistry[K]>(key);
