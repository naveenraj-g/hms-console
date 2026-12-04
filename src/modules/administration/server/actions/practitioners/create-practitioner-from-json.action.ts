"use server";

import { FhirJsonImportSchema } from "@/modules/shared/entities/fhir";
import { permissionAction } from "@/modules/shared/server/actions";
import { createPractitionerFromJsonController } from "../../interface-adapters/practitioners";

/**
 * Creates a Practitioner from a pasted FHIR R4 JSON resource. The same permission as the form (`practitioner:create`):
 * it is another way in, not more access. The text is never logged.
 */
export const createPractitionerFromJsonAction = permissionAction("practitioner:create")
  .metadata({ name: "administration.practitioner.createFromJson" })
  .inputSchema(FhirJsonImportSchema)
  .action(async ({ parsedInput }) => createPractitionerFromJsonController(parsedInput.json));
