import "server-only";

import type { ResourceView } from "@/modules/shared/server/fhir/resource-service";
import { getActor } from "@/modules/shared/server/auth/actor";
import type { CareTeam } from "../../../entities/care-team";
import { administration } from "../../di";

/** Entry point for the quick-view drawer: one care team, and its FHIR JSON. */
export async function viewCareTeamController(id: string): Promise<ResourceView<CareTeam>> {
  return administration("ViewCareTeam")(await getActor(), id);
}
