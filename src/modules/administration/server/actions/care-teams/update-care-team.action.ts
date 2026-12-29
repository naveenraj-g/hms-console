"use server";

import { permissionAction } from "@/modules/shared/server/actions";
import { CareTeamUpdateSchema } from "../../../entities/care-team";
import { updateCareTeamController } from "../../interface-adapters/care-teams";

/** Updates a care team. Needs `care_team:update`. */
export const updateCareTeamAction = permissionAction("care_team:update")
  .metadata({ name: "administration.careTeam.update" })
  .inputSchema(CareTeamUpdateSchema)
  .action(async ({ parsedInput }) => updateCareTeamController(parsedInput));
