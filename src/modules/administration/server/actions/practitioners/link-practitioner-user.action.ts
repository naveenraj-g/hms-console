"use server";

import { LinkUserSchema } from "@/modules/shared/entities/fhir";
import { permissionAction } from "@/modules/shared/server/actions";
import { linkPractitionerUserController } from "../../interface-adapters/practitioners";

/** Links an IAM user to a practitioner (replacing any previous link). Needs `practitioner:link`. */
export const linkPractitionerUserAction = permissionAction("practitioner:link")
  .metadata({ name: "administration.practitioner.linkUser" })
  .inputSchema(LinkUserSchema)
  .action(async ({ parsedInput }) => linkPractitionerUserController(parsedInput.id, parsedInput.userId));
