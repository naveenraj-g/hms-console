"use server";

import { permissionAction } from "@/modules/shared/server/actions";
import { PlanDefinitionFormSchema } from "../../../entities/plan-definition";
import { createPlanDefinitionController } from "../../interface-adapters/plan-definitions";

/** Creates a plan definition. Needs `plan_definition:create`. */
export const createPlanDefinitionAction = permissionAction("plan_definition:create")
  .metadata({ name: "administration.planDefinition.create" })
  .inputSchema(PlanDefinitionFormSchema)
  .action(async ({ parsedInput }) => createPlanDefinitionController(parsedInput));
