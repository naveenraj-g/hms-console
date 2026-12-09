"use server";

import { permissionAction } from "@/modules/shared/server/actions";
import { PatientRegistrationSchema, registrationToPatient } from "../../../entities/registration";
import { createPatientController } from "../../interface-adapters/patients";

/** Registers a patient from the short front desk form. The same permission and the same controller as the detailed form. */
export const createPatientRegistrationAction = permissionAction("patient:create")
  .metadata({ name: "patients.patient.register" })
  .inputSchema(PatientRegistrationSchema)
  .action(async ({ parsedInput }) => createPatientController(registrationToPatient(parsedInput)));
