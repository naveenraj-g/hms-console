"use server";

import { permissionAction } from "@/modules/shared/server/actions";
import { PrepareSchema } from "../../../entities/pharmacy";
import { preparePrescriptionController } from "../../interface-adapters/prescriptions";

/** The pharmacist decides what can be given: a quantity (a MedicationDispense in preparation), a hold, or a decline. */
export const preparePrescriptionAction = permissionAction("medication_dispense:create")
  .metadata({ name: "pharmacy.prepare" })
  .inputSchema(PrepareSchema)
  .action(async ({ parsedInput }) => preparePrescriptionController(parsedInput));
