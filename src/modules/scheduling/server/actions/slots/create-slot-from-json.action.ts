"use server";

import { FhirJsonImportSchema } from "@/modules/shared/entities/fhir";
import { permissionAction } from "@/modules/shared/server/actions";
import { createSlotFromJsonController } from "../../interface-adapters/slots";

/**
 * Creates a Slot from a pasted FHIR R4 JSON resource. The same permission as the form (`slot:create`):
 * it is another way in, not more access. The text is never logged.
 */
export const createSlotFromJsonAction = permissionAction("slot:create")
  .metadata({ name: "scheduling.slot.createFromJson" })
  .inputSchema(FhirJsonImportSchema)
  .action(async ({ parsedInput }) => createSlotFromJsonController(parsedInput.json));
