"use server";

import { z } from "zod";
import { permissionAction } from "@/modules/shared/server/actions";
import { FHIR_ID } from "@/modules/shared/entities/fhir";
import { deleteActivityDefinitionController } from "../../interface-adapters/activity-definitions";

const DeleteSchema = z.object({ id: z.string().regex(FHIR_ID) });

/** Deletes an activity definition. Needs `activity_definition:delete`. */
export const deleteActivityDefinitionAction = permissionAction("activity_definition:delete")
  .metadata({ name: "administration.activityDefinition.delete" })
  .inputSchema(DeleteSchema)
  .action(async ({ parsedInput }) => deleteActivityDefinitionController(parsedInput.id));
