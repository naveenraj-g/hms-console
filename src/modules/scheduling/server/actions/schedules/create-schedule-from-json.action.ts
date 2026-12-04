"use server";

import { FhirJsonImportSchema } from "@/modules/shared/entities/fhir";
import { permissionAction } from "@/modules/shared/server/actions";
import { createScheduleFromJsonController } from "../../interface-adapters/schedules";

/**
 * Creates a Schedule from a pasted FHIR R4 JSON resource. The same permission as the form (`schedule:create`):
 * it is another way in, not more access. The text is never logged.
 */
export const createScheduleFromJsonAction = permissionAction("schedule:create")
  .metadata({ name: "scheduling.schedule.createFromJson" })
  .inputSchema(FhirJsonImportSchema)
  .action(async ({ parsedInput }) => createScheduleFromJsonController(parsedInput.json));
