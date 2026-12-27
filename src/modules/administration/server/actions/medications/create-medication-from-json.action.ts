"use server";

import { FhirJsonImportSchema } from "@/modules/shared/entities/fhir";
import { permissionAction } from "@/modules/shared/server/actions";
import { createMedicationFromJsonController } from "../../interface-adapters/medications";

/** Creates a medication from pasted FHIR JSON. Needs `medication:create`. */
export const createMedicationFromJsonAction = permissionAction("medication:create")
  .metadata({ name: "administration.medication.createFromJson" })
  .inputSchema(FhirJsonImportSchema)
  .action(async ({ parsedInput }) => createMedicationFromJsonController(parsedInput.json));
