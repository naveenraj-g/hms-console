"use server";

import { FhirJsonImportSchema } from "@/modules/shared/entities/fhir";
import { permissionAction } from "@/modules/shared/server/actions";
import { createOrganizationFromJsonController } from "../../interface-adapters/organizations";

/**
 * Creates an organization from a pasted FHIR R4 JSON resource. The same permission as the form
 * (`organization:create`): it is another way in, not more access. The text is never logged.
 */
export const createOrganizationFromJsonAction = permissionAction("organization:create")
  .metadata({ name: "administration.organization.createFromJson" })
  .inputSchema(FhirJsonImportSchema)
  .action(async ({ parsedInput }) => createOrganizationFromJsonController(parsedInput.json));
