"use server";

import { permissionAction } from "@/modules/shared/server/actions";
import { PractitionerUpdateSchema } from "../../entities/practitioner";
import { updatePractitionerController } from "../interface-adapters/practitioners/practitioner.controllers";

/** Updates a practitioner. Needs `practitioner:update`. */
export const updatePractitionerAction = permissionAction("practitioner:update")
  .metadata({ name: "administration.practitioner.update" })
  .inputSchema(PractitionerUpdateSchema)
  .action(async ({ parsedInput }) => updatePractitionerController(parsedInput));
