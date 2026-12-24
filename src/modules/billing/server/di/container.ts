import { createContainer } from "@evyweb/ioctopus";
import { graphQLClient } from "@/modules/shared/server/graphql";
import { registerBillingModule, registerPatientsModule } from "./modules";
import type { BillingRegistry } from "./types";

/** The module's own container (one per module). Each resource registers itself in `modules/<resource>`. */
const container = createContainer<BillingRegistry>();

container.bind("GraphQLClient").toValue(graphQLClient);
registerPatientsModule(container);
registerBillingModule(container);

export const billing = <K extends keyof BillingRegistry>(key: K): BillingRegistry[K] =>
  (container as unknown as { get<T>(key: string): T }).get<BillingRegistry[K]>(key);
