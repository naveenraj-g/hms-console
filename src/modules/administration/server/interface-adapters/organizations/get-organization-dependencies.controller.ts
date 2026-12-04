import "server-only";

import { getActor } from "@/modules/shared/server/auth/actor";
import type { DependencyMode, DependencyReport } from "@/modules/shared/entities/hierarchy";
import { administration } from "../../di";

/** Entry point for the dependency check: what still depends on an organization (stops it being turned off or deleted). */
export async function getOrganizationDependenciesController(id: string, mode: DependencyMode): Promise<DependencyReport> {
  return administration("GetOrganizationDependencies")(await getActor(), id, mode);
}
