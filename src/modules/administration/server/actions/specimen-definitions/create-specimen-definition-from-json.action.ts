"use server";

import { FhirJsonImportSchema } from "@/modules/shared/entities/fhir";
import { permissionAction } from "@/modules/shared/server/actions";
import { createSpecimenDefinitionFromJsonController } from "../../interface-adapters/specimen-definitions";

/** Creates a specimen definition from pasted FHIR JSON. Needs `specimen_definition:create`. */
export const createSpecimenDefinitionFromJsonAction = permissionAction("specimen_definition:create")
  .metadata({ name: "administration.specimenDefinition.createFromJson" })
  .inputSchema(FhirJsonImportSchema)
  .action(async ({ parsedInput }) => createSpecimenDefinitionFromJsonController(parsedInput.json));

