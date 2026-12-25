"use server";

import { permissionAction } from "@/modules/shared/server/actions";
import { SpecimenDefinitionUpdateSchema } from "../../../entities/specimen-definition";
import { updateSpecimenDefinitionController } from "../../interface-adapters/specimen-definitions";

/** Updates a specimen definition. Needs `specimen_definition:update`. */
export const updateSpecimenDefinitionAction = permissionAction("specimen_definition:update")
  .metadata({ name: "administration.specimenDefinition.update" })
  .inputSchema(SpecimenDefinitionUpdateSchema)
  .action(async ({ parsedInput }) => updateSpecimenDefinitionController(parsedInput));

