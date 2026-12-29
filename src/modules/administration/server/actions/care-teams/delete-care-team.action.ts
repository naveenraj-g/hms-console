"use server";

import { z } from "zod";
import { permissionAction } from "@/modules/shared/server/actions";
import { deleteCareTeamController } from "../../interface-adapters/care-teams";

const DeleteSchema = z.object({ id: z.string().regex(/^[A-Za-z0-9\-.]{1,64}$/) });

/** Deletes a care team. Needs `care_team:delete`. */
export const deleteCareTeamAction = permissionAction("care_team:delete")
  .metadata({ name: "administration.careTeam.delete" })
  .inputSchema(DeleteSchema)
  .action(async ({ parsedInput }) => deleteCareTeamController(parsedInput.id));
