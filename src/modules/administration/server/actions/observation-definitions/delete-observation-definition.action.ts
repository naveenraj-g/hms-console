"use server";

import { z } from "zod";
import { permissionAction } from "@/modules/shared/server/actions";
import { deleteObservationDefinitionController } from "../../interface-adapters/observation-definitions";

const DeleteSchema = z.object({ id: z.string().regex(/^[A-Za-z0-9\-.]{1,64}$/) });

/** Deletes an observation definition. Needs `observation_definition:delete`. */
export const deleteObservationDefinitionAction = permissionAction("observation_definition:delete")
  .metadata({ name: "administration.observationDefinition.delete" })
  .inputSchema(DeleteSchema)
  .action(async ({ parsedInput }) => deleteObservationDefinitionController(parsedInput.id));
