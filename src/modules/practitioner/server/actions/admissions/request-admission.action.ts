"use server";

import { permissionAction } from "@/modules/shared/server/actions";
import { AdmissionSchema } from "@/modules/shared/entities/admission";
import { requestAdmissionController } from "../../interface-adapters/admissions";

/** The doctor asks for the patient to be admitted (a planned inpatient Encounter). */
export const requestAdmissionAction = permissionAction("encounter:create")
  .metadata({ name: "practitioner.admission.request" })
  .inputSchema(AdmissionSchema)
  .action(async ({ parsedInput }) => requestAdmissionController(parsedInput));
