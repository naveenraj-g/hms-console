"use server";

import { FhirJsonImportSchema } from "@/modules/shared/entities/fhir";
import { permissionAction } from "@/modules/shared/server/actions";
import { createCoverageFromJsonController } from "../../interface-adapters/coverages";

/**
 * Creates a Coverage from a pasted FHIR R4 JSON resource. The same permission as the form (`coverage:create`):
 * it is another way in, not more access. The text is never logged.
 */
export const createCoverageFromJsonAction = permissionAction("coverage:create")
  .metadata({ name: "patients.coverage.createFromJson" })
  .inputSchema(FhirJsonImportSchema)
  .action(async ({ parsedInput }) => createCoverageFromJsonController(parsedInput.json));
