"use server";

import { FhirJsonImportSchema } from "@/modules/shared/entities/fhir";
import { permissionAction } from "@/modules/shared/server/actions";
import { createObservationDefinitionFromJsonController } from "../../interface-adapters/observation-definitions";

/** Creates an observation definition from pasted FHIR JSON. Needs `observation_definition:create`. */
export const createObservationDefinitionFromJsonAction = permissionAction("observation_definition:create")
  .metadata({ name: "administration.observationDefinition.createFromJson" })
  .inputSchema(FhirJsonImportSchema)
  .action(async ({ parsedInput }) => createObservationDefinitionFromJsonController(parsedInput.json));
