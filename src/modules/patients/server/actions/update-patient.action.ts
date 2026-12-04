"use server";

import { permissionAction } from "@/modules/shared/server/actions";
import { PatientUpdateSchema } from "../../entities/patient";
import { updatePatientController } from "../interface-adapters/patients/patient.controllers";

/** Updates a patient. Needs `patient:update`. */
export const updatePatientAction = permissionAction("patient:update")
  .metadata({ name: "patients.patient.update" })
  .inputSchema(PatientUpdateSchema)
  .action(async ({ parsedInput }) => updatePatientController(parsedInput));
