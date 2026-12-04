"use server";

import { FhirJsonImportSchema } from "@/modules/shared/entities/fhir";
import { permissionAction } from "@/modules/shared/server/actions";
import { createEndpointFromJsonController } from "../../interface-adapters/endpoints";

/**
 * Creates a Endpoint from a pasted FHIR R4 JSON resource. The same permission as the form (`endpoint:create`):
 * it is another way in, not more access. The text is never logged.
 */
export const createEndpointFromJsonAction = permissionAction("endpoint:create")
  .metadata({ name: "administration.endpoint.createFromJson" })
  .inputSchema(FhirJsonImportSchema)
  .action(async ({ parsedInput }) => createEndpointFromJsonController(parsedInput.json));
