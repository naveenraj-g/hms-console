import { createContainer } from "@evyweb/ioctopus";
import { graphQLClient } from "@/modules/shared/server/graphql";
import { registerOrdersModule, registerPatientsModule, registerWorkModule } from "./modules";
import type { LaboratoryRegistry } from "./types";

/** The module's own container (one per module). Each resource registers itself in `modules/<resource>`. */
const container = createContainer<LaboratoryRegistry>();

container.bind("GraphQLClient").toValue(graphQLClient);
registerOrdersModule(container);
registerPatientsModule(container);
registerWorkModule(container);

export const laboratory = <K extends keyof LaboratoryRegistry>(key: K): LaboratoryRegistry[K] =>
  (container as unknown as { get<T>(key: string): T }).get<LaboratoryRegistry[K]>(key);
