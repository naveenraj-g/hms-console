import "server-only";

import type { ResourceView } from "@/modules/shared/server/fhir/resource-service";
import { getActor } from "@/modules/shared/server/auth/actor";
import type { CareTeam, TCareTeamForm, TCareTeamUpdate } from "../../../entities/care-team";
import { administration } from "../../di";
import type { CareTeamOption } from "./care-team.option";
import { careTeamName } from "./care-team.presenter";

/** Entry point for the edit page. */
export async function getCareTeamController(id: string): Promise<CareTeam> {
  return administration("GetCareTeam")(await getActor(), id);
}

/** Entry point for the "care team" picker (search as you type). */
export async function searchCareTeamOptionsController(text: string): Promise<CareTeamOption[]> {
  return administration("SearchCareTeamOptions")(await getActor(), text);
}

/** Entry point for the quick-view drawer: one care team, and its FHIR JSON. */
export async function viewCareTeamController(id: string): Promise<ResourceView<CareTeam>> {
  return administration("ViewCareTeam")(await getActor(), id);
}

export async function createCareTeamController(input: TCareTeamForm): Promise<{ id: string; name: string }> {
  const created = await administration("CreateCareTeam")(await getActor(), input);
  return { id: created.id, name: careTeamName(created) };
}

export async function createCareTeamFromJsonController(json: string): Promise<{ id: string; name: string }> {
  const created = await administration("CreateCareTeamFromJson")(await getActor(), json);
  return { id: created.id, name: careTeamName(created) };
}

export async function updateCareTeamController(input: TCareTeamUpdate): Promise<{ id: string; name: string }> {
  const { id, ...command } = input;
  const updated = await administration("UpdateCareTeam")(await getActor(), id, command);
  return { id: updated.id, name: careTeamName(updated) };
}

export async function deleteCareTeamController(id: string): Promise<void> {
  await administration("DeleteCareTeam")(await getActor(), id);
}
