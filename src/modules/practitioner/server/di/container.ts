import "server-only";

import { createContainer } from "@evyweb/ioctopus";
import { graphQLClient } from "@/modules/shared/server/graphql";
import { registerAdmissionsModule, registerLifestyleModule, registerNotesModule, registerNursingModule, registerVisitsModule, registerVitalsModule } from "./modules";
import type { PractitionerRegistry } from "./types";

/** The module's own container (one per module). Each resource registers itself in `modules/<resource>`. */
const container = createContainer<PractitionerRegistry>();

container.bind("GraphQLClient").toValue(graphQLClient);
registerVisitsModule(container);
registerNotesModule(container);
registerVitalsModule(container);
registerLifestyleModule(container);
registerAdmissionsModule(container);
registerNursingModule(container);

export const practitioner = <K extends keyof PractitionerRegistry>(key: K): PractitionerRegistry[K] =>
  (container as unknown as { get<T>(key: string): T }).get<PractitionerRegistry[K]>(key);
