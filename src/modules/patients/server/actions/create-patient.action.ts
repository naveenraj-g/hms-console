"use server";

import { permissionAction } from "@/modules/shared/server/actions";
import { PatientFormSchema } from "../../entities/patient";
import { createPatientController } from "../interface-adapters/patients/patient.controllers";

/** Creates a patient. Needs `patient:create` (checked here, and again by the gateway from the token). */
export const createPatientAction = permissionAction("patient:create")
  .metadata({ name: "patients.patient.create" })
  .inputSchema(PatientFormSchema)
  .action(async ({ parsedInput }) => createPatientController(parsedInput));
