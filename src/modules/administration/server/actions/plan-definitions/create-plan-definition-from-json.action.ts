"use server";

import { FhirJsonImportSchema } from "@/modules/shared/entities/fhir";
import { permissionAction } from "@/modules/shared/server/actions";
import { createPlanDefinitionFromJsonController } from "../../interface-adapters/plan-definitions";

/** Creates a plan definition from pasted FHIR JSON. Needs `plan_definition:create`. */
export const createPlanDefinitionFromJsonAction = permissionAction("plan_definition:create")
  .metadata({ name: "administration.planDefinition.createFromJson" })
  .inputSchema(FhirJsonImportSchema)
  .action(async ({ parsedInput }) => createPlanDefinitionFromJsonController(parsedInput.json));
