"use server";

import { permissionAction } from "@/modules/shared/server/actions";
import { CareTeamFormSchema } from "../../../entities/care-team";
import { createCareTeamController } from "../../interface-adapters/care-teams";

/** Creates a care team. Needs `care_team:create`. */
export const createCareTeamAction = permissionAction("care_team:create")
  .metadata({ name: "administration.careTeam.create" })
  .inputSchema(CareTeamFormSchema)
  .action(async ({ parsedInput }) => createCareTeamController(parsedInput));
