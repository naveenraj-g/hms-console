import "server-only";

import { createContainer } from "@evyweb/ioctopus";
import { graphQLClient } from "@/modules/shared/server/graphql";
import { registerAdmissionsModule, registerBedsModule, registerPatientsModule } from "./modules";
import type { InpatientRegistry } from "./types";

/** The module's own container (one per module). Each resource registers itself in `modules/<resource>`. */
const container = createContainer<InpatientRegistry>();

container.bind("GraphQLClient").toValue(graphQLClient);
registerPatientsModule(container);
registerAdmissionsModule(container);
registerBedsModule(container);

export const inpatient = <K extends keyof InpatientRegistry>(key: K): InpatientRegistry[K] => (container as unknown as { get<T>(key: string): T }).get<InpatientRegistry[K]>(key);
