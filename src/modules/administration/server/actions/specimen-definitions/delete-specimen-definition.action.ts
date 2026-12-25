"use server";

import { z } from "zod";
import { permissionAction } from "@/modules/shared/server/actions";
import { deleteSpecimenDefinitionController } from "../../interface-adapters/specimen-definitions";

const DeleteSchema = z.object({ id: z.string().regex(/^[A-Za-z0-9\-.]{1,64}$/) });

/** Deletes a specimen definition. Needs `specimen_definition:delete`. */
export const deleteSpecimenDefinitionAction = permissionAction("specimen_definition:delete")
  .metadata({ name: "administration.specimenDefinition.delete" })
  .inputSchema(DeleteSchema)
  .action(async ({ parsedInput }) => deleteSpecimenDefinitionController(parsedInput.id));

