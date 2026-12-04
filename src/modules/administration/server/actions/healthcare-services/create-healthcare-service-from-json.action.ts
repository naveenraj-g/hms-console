"use server";

import { FhirJsonImportSchema } from "@/modules/shared/entities/fhir";
import { permissionAction } from "@/modules/shared/server/actions";
import { createHealthcareServiceFromJsonController } from "../../interface-adapters/healthcare-services";

/**
 * Creates a HealthcareService from a pasted FHIR R4 JSON resource. The same permission as the form (`healthcare_service:create`):
 * it is another way in, not more access. The text is never logged.
 */
export const createHealthcareServiceFromJsonAction = permissionAction("healthcare_service:create")
  .metadata({ name: "administration.healthcareService.createFromJson" })
  .inputSchema(FhirJsonImportSchema)
  .action(async ({ parsedInput }) => createHealthcareServiceFromJsonController(parsedInput.json));
