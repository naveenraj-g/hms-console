"use server";

import { permissionAction } from "@/modules/shared/server/actions";
import { DispenseSchema } from "../../../entities/pharmacy";
import { dispensePrescriptionController } from "../../interface-adapters/prescriptions";

/** Hands a prepared and paid prescription over (the MedicationDispense becomes completed). */
export const dispensePrescriptionAction = permissionAction("medication_dispense:update")
  .metadata({ name: "pharmacy.dispense" })
  .inputSchema(DispenseSchema)
  .action(async ({ parsedInput }) => dispensePrescriptionController(parsedInput));
