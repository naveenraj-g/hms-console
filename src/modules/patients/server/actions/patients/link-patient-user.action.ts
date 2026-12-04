"use server";

import { LinkUserSchema } from "@/modules/shared/entities/fhir";
import { permissionAction } from "@/modules/shared/server/actions";
import { linkPatientUserController } from "../../interface-adapters/patients";

/** Links an IAM user to a patient (replacing any previous link). Needs `patient:link`. */
export const linkPatientUserAction = permissionAction("patient:link")
  .metadata({ name: "patients.patient.linkUser" })
  .inputSchema(LinkUserSchema)
  .action(async ({ parsedInput }) => linkPatientUserController(parsedInput.id, parsedInput.userId));
