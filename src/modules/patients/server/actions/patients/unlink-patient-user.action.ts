"use server";

import { UnlinkUserSchema } from "@/modules/shared/entities/fhir";
import { permissionAction } from "@/modules/shared/server/actions";
import { unlinkPatientUserController } from "../../interface-adapters/patients";

/** Clears the user link of a patient. Needs `patient:link`. */
export const unlinkPatientUserAction = permissionAction("patient:link")
  .metadata({ name: "patients.patient.unlinkUser" })
  .inputSchema(UnlinkUserSchema)
  .action(async ({ parsedInput }) => unlinkPatientUserController(parsedInput.id));
