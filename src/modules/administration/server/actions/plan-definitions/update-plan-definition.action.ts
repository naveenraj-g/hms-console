"use server";

import { permissionAction } from "@/modules/shared/server/actions";
import { PlanDefinitionUpdateSchema } from "../../../entities/plan-definition";
import { updatePlanDefinitionController } from "../../interface-adapters/plan-definitions";

/** Updates a plan definition. Needs `plan_definition:update`. */
export const updatePlanDefinitionAction = permissionAction("plan_definition:update")
  .metadata({ name: "administration.planDefinition.update" })
  .inputSchema(PlanDefinitionUpdateSchema)
  .action(async ({ parsedInput }) => updatePlanDefinitionController(parsedInput));
