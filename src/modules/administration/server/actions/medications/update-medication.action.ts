"use server";

import { permissionAction } from "@/modules/shared/server/actions";
import { MedicationUpdateSchema } from "../../../entities/medication";
import { updateMedicationController } from "../../interface-adapters/medications";

/** Updates a medication. Needs `medication:update`. */
export const updateMedicationAction = permissionAction("medication:update")
  .metadata({ name: "administration.medication.update" })
  .inputSchema(MedicationUpdateSchema)
  .action(async ({ parsedInput }) => updateMedicationController(parsedInput));
