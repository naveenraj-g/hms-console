"use server";

import { FhirJsonImportSchema } from "@/modules/shared/entities/fhir";
import { permissionAction } from "@/modules/shared/server/actions";
import { createPractitionerRoleFromJsonController } from "../../interface-adapters/practitioner-roles";

/**
 * Creates a PractitionerRole from a pasted FHIR R4 JSON resource. The same permission as the form (`practitioner_role:create`):
 * it is another way in, not more access. The text is never logged.
 */
export const createPractitionerRoleFromJsonAction = permissionAction("practitioner_role:create")
  .metadata({ name: "administration.practitionerRole.createFromJson" })
  .inputSchema(FhirJsonImportSchema)
  .action(async ({ parsedInput }) => createPractitionerRoleFromJsonController(parsedInput.json));
