"use server";

import { permissionAction } from "@/modules/shared/server/actions";
import { ActivityDefinitionUpdateSchema } from "../../../entities/activity-definition";
import { updateActivityDefinitionController } from "../../interface-adapters/activity-definitions";

/** Updates an activity definition. Needs `activity_definition:update`. */
export const updateActivityDefinitionAction = permissionAction("activity_definition:update")
  .metadata({ name: "administration.activityDefinition.update" })
  .inputSchema(ActivityDefinitionUpdateSchema)
  .action(async ({ parsedInput }) => updateActivityDefinitionController(parsedInput));
