"use server";

import { FhirJsonImportSchema } from "@/modules/shared/entities/fhir";
import { permissionAction } from "@/modules/shared/server/actions";
import { createLocationFromJsonController } from "../../interface-adapters/locations";

/**
 * Creates a Location from a pasted FHIR R4 JSON resource. The same permission as the form (`location:create`):
 * it is another way in, not more access. The text is never logged.
 */
export const createLocationFromJsonAction = permissionAction("location:create")
  .metadata({ name: "administration.location.createFromJson" })
  .inputSchema(FhirJsonImportSchema)
  .action(async ({ parsedInput }) => createLocationFromJsonController(parsedInput.json));
