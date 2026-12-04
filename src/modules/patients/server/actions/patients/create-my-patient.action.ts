"use server";

import { permissionAction } from "@/modules/shared/server/actions";
import { PatientFormSchema } from "../../../entities/patient";
import { createMyPatientController } from "../../interface-adapters/patients";

/**
 * Self-registration: creates a patient and links it to the signed-in user. Needs only `patient:create`. The browser
 * cannot say WHICH user: the gateway links the user in the token. It refuses it if that user already has a patient.
 */
export const createMyPatientAction = permissionAction("patient:create")
  .metadata({ name: "patients.patient.createMine" })
  .inputSchema(PatientFormSchema)
  .action(async ({ parsedInput }) => createMyPatientController(parsedInput));
