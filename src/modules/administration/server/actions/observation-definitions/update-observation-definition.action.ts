"use server";

import { permissionAction } from "@/modules/shared/server/actions";
import { ObservationDefinitionUpdateSchema } from "../../../entities/observation-definition";
import { updateObservationDefinitionController } from "../../interface-adapters/observation-definitions";

/** Updates an observation definition. Needs `observation_definition:update`. */
export const updateObservationDefinitionAction = permissionAction("observation_definition:update")
  .metadata({ name: "administration.observationDefinition.update" })
  .inputSchema(ObservationDefinitionUpdateSchema)
  .action(async ({ parsedInput }) => updateObservationDefinitionController(parsedInput));
