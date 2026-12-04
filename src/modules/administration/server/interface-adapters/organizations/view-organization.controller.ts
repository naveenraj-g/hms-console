import "server-only";

import { getActor } from "@/modules/shared/server/auth/actor";
import type { ResourceView } from "@/modules/shared/server/fhir/resource-service";
import type { Organization } from "../../../entities/organization";
import { administration } from "../../di";

/** Entry point for the quick-view drawer: one organization, and its FHIR JSON. */
export async function viewOrganizationController(id: string): Promise<ResourceView<Organization>> {
  return administration("ViewOrganization")(await getActor(), id);
}
