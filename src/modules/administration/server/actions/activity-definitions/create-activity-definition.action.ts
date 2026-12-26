"use server";

import { permissionAction } from "@/modules/shared/server/actions";
import { ActivityDefinitionFormSchema } from "../../../entities/activity-definition";
import { createActivityDefinitionController } from "../../interface-adapters/activity-definitions";

/** Creates an activity definition. Needs `activity_definition:create`. */
export const createActivityDefinitionAction = permissionAction("activity_definition:create")
  .metadata({ name: "administration.activityDefinition.create" })
  .inputSchema(ActivityDefinitionFormSchema)
  .action(async ({ parsedInput }) => createActivityDefinitionController(parsedInput));
