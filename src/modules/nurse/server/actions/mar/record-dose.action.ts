"use server";

import { permissionAction } from "@/modules/shared/server/actions";
import { RecordDoseSchema } from "../../../entities/mar";
import { recordDoseController } from "../../interface-adapters/mar";

/** Records a dose as given or not given (a MedicationAdministration), through the gateway with the nurse's own token. */
export const recordDoseAction = permissionAction("medication_administration:create")
  .metadata({ name: "nurse.mar.record" })
  .inputSchema(RecordDoseSchema)
  .action(async ({ parsedInput }) => recordDoseController(parsedInput));
