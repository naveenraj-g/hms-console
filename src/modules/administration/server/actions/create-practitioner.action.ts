"use server";

import { permissionAction } from "@/modules/shared/server/actions";
import { PractitionerFormSchema } from "../../entities/practitioner";
import { createPractitionerController } from "../interface-adapters/practitioners/practitioner.controllers";

/** Creates a practitioner. Needs `practitioner:create` (checked here, and again by the gateway from the token). */
export const createPractitionerAction = permissionAction("practitioner:create")
  .metadata({ name: "administration.practitioner.create" })
  .inputSchema(PractitionerFormSchema)
  .action(async ({ parsedInput }) => createPractitionerController(parsedInput));
