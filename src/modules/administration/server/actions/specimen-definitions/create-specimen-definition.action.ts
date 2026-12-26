"use server";

import { permissionAction } from "@/modules/shared/server/actions";
import { SpecimenDefinitionFormSchema } from "../../../entities/specimen-definition";
import { createSpecimenDefinitionController } from "../../interface-adapters/specimen-definitions";

/** Creates a specimen definition. Needs `specimen_definition:create`. */
export const createSpecimenDefinitionAction = permissionAction("specimen_definition:create")
  .metadata({ name: "administration.specimenDefinition.create" })
  .inputSchema(SpecimenDefinitionFormSchema)
  .action(async ({ parsedInput }) => createSpecimenDefinitionController(parsedInput));

