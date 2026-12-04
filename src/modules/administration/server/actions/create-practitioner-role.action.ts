"use server";

import { permissionAction } from "@/modules/shared/server/actions";
import { PractitionerRoleFormSchema } from "../../entities/practitioner-role";
import { createPractitionerRoleController } from "../interface-adapters/practitioner-roles/practitioner-role.controllers";

/** Creates a practitionerRole. Needs `practitioner_role:create` (checked here, and again by the gateway from the token). */
export const createPractitionerRoleAction = permissionAction("practitioner_role:create")
  .metadata({ name: "administration.practitionerRole.create" })
  .inputSchema(PractitionerRoleFormSchema)
  .action(async ({ parsedInput }) => createPractitionerRoleController(parsedInput));
