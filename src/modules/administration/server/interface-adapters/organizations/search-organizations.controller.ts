import "server-only";

import { getActor } from "@/modules/shared/server/auth/actor";
import { administration } from "../../di/administration.container";

export interface OrganizationOption {
  /** FHIR reference, "Organization/123". */
  reference: string;
  name: string;
}

/** Entry point for the organization picker (search as you type): the first matches by name, as links. */
export async function searchOrganizationOptionsController(search: string, limit = 20): Promise<OrganizationOption[]> {
  const actor = await getActor();
  const page = await administration("ListOrganizations")(actor, { search, page: 1, pageSize: limit, sort: { field: "name", desc: false } });
  return page.items.map((organization) => ({ reference: `Organization/${organization.id}`, name: organization.name }));
}
