"use server";

import { permissionAction } from "@/modules/shared/server/actions";
import { ObservationDefinitionFormSchema } from "../../../entities/observation-definition";
import { createObservationDefinitionController } from "../../interface-adapters/observation-definitions";

/** Creates an observation definition. Needs `observation_definition:create`. */
export const createObservationDefinitionAction = permissionAction("observation_definition:create")
  .metadata({ name: "administration.observationDefinition.create" })
  .inputSchema(ObservationDefinitionFormSchema)
  .action(async ({ parsedInput }) => createObservationDefinitionController(parsedInput));
