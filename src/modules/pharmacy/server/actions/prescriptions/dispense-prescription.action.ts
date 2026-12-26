"use server";

import { permissionAction } from "@/modules/shared/server/actions";
import { DispenseSchema } from "../../../entities/pharmacy";
import { dispensePrescriptionController } from "../../interface-adapters/prescriptions";

/** Hands a paid prescription over to the patient (a completed MedicationDispense). */
export const dispensePrescriptionAction = permissionAction("medication_dispense:create")
  .metadata({ name: "pharmacy.dispense" })
  .inputSchema(DispenseSchema)
  .action(async ({ parsedInput }) => dispensePrescriptionController(parsedInput));
