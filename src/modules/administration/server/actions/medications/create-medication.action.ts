"use server";

import { permissionAction } from "@/modules/shared/server/actions";
import { MedicationFormSchema } from "../../../entities/medication";
import { createMedicationController } from "../../interface-adapters/medications";

/** Creates a medication. Needs `medication:create`. */
export const createMedicationAction = permissionAction("medication:create")
  .metadata({ name: "administration.medication.create" })
  .inputSchema(MedicationFormSchema)
  .action(async ({ parsedInput }) => createMedicationController(parsedInput));
