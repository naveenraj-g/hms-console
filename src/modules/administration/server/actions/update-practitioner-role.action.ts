"use server";

import { permissionAction } from "@/modules/shared/server/actions";
import { PractitionerRoleUpdateSchema } from "../../entities/practitioner-role";
import { updatePractitionerRoleController } from "../interface-adapters/practitioner-roles/practitioner-role.controllers";

/** Updates a practitionerRole. Needs `practitioner_role:update`. */
export const updatePractitionerRoleAction = permissionAction("practitioner_role:update")
  .metadata({ name: "administration.practitionerRole.update" })
  .inputSchema(PractitionerRoleUpdateSchema)
  .action(async ({ parsedInput }) => updatePractitionerRoleController(parsedInput));
