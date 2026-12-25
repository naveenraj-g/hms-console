"use server";

import { FhirJsonImportSchema } from "@/modules/shared/entities/fhir";
import { permissionAction } from "@/modules/shared/server/actions";
import { createActivityDefinitionFromJsonController } from "../../interface-adapters/activity-definitions";

/** Creates an activity definition from pasted FHIR JSON. Needs `activity_definition:create`. */
export const createActivityDefinitionFromJsonAction = permissionAction("activity_definition:create")
  .metadata({ name: "administration.activityDefinition.createFromJson" })
  .inputSchema(FhirJsonImportSchema)
  .action(async ({ parsedInput }) => createActivityDefinitionFromJsonController(parsedInput.json));
