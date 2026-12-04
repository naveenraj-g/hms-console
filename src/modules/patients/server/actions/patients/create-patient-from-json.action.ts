"use server";

import { FhirJsonImportSchema } from "@/modules/shared/entities/fhir";
import { permissionAction } from "@/modules/shared/server/actions";
import { createPatientFromJsonController } from "../../interface-adapters/patients";

/**
 * Creates a Patient from a pasted FHIR R4 JSON resource. The same permission as the form (`patient:create`):
 * it is another way in, not more access. The text is never logged.
 */
export const createPatientFromJsonAction = permissionAction("patient:create")
  .metadata({ name: "patients.patient.createFromJson" })
  .inputSchema(FhirJsonImportSchema)
  .action(async ({ parsedInput }) => createPatientFromJsonController(parsedInput.json));
