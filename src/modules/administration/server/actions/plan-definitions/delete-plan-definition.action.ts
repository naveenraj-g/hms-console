"use server";

import { z } from "zod";
import { permissionAction } from "@/modules/shared/server/actions";
import { deletePlanDefinitionController } from "../../interface-adapters/plan-definitions";

const DeleteSchema = z.object({ id: z.string().regex(/^[A-Za-z0-9\-.]{1,64}$/) });

/** Deletes a plan definition. Needs `plan_definition:delete`. */
export const deletePlanDefinitionAction = permissionAction("plan_definition:delete")
  .metadata({ name: "administration.planDefinition.delete" })
  .inputSchema(DeleteSchema)
  .action(async ({ parsedInput }) => deletePlanDefinitionController(parsedInput.id));
