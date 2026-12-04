"use server";

import { z } from "zod";
import { permissionAction } from "@/modules/shared/server/actions";
import { deletePatientController } from "../interface-adapters/patients/patient.controllers";

/** Deletes a patient. Needs `patient:delete`. The FHIR server may refuse (e.g. others still point at it). */
export const deletePatientAction = permissionAction("patient:delete")
  .metadata({ name: "patients.patient.delete" })
  .inputSchema(z.object({ id: z.string().regex(/^[A-Za-z0-9\-.]{1,64}$/) }))
  .action(async ({ parsedInput }) => deletePatientController(parsedInput.id));
