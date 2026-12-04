"use server";

import { UnlinkUserSchema } from "@/modules/shared/entities/fhir";
import { permissionAction } from "@/modules/shared/server/actions";
import { unlinkPractitionerUserController } from "../../interface-adapters/practitioners";

/** Clears the user link of a practitioner. Needs `practitioner:link`. */
export const unlinkPractitionerUserAction = permissionAction("practitioner:link")
  .metadata({ name: "administration.practitioner.unlinkUser" })
  .inputSchema(UnlinkUserSchema)
  .action(async ({ parsedInput }) => unlinkPractitionerUserController(parsedInput.id));
