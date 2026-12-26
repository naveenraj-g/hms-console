import { createContainer } from "@evyweb/ioctopus";
import { graphQLClient } from "@/modules/shared/server/graphql";
import { registerPatientsModule, registerPrescriptionsModule } from "./modules";
import type { PharmacyRegistry } from "./types";

/** The module's own container (one per module). Each resource registers itself in `modules/<resource>`. */
const container = createContainer<PharmacyRegistry>();

container.bind("GraphQLClient").toValue(graphQLClient);
registerPatientsModule(container);
registerPrescriptionsModule(container);

export const pharmacy = <K extends keyof PharmacyRegistry>(key: K): PharmacyRegistry[K] =>
  (container as unknown as { get<T>(key: string): T }).get<PharmacyRegistry[K]>(key);
