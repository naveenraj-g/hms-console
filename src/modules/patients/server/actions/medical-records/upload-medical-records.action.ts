"use server";

import { permissionAction } from "@/modules/shared/server/actions";
import { UploadMedicalRecordsSchema } from "../../../entities/medical-record";
import { uploadMedicalRecordsController } from "../../interface-adapters/medical-records";

/**
 * Saves files already uploaded to file storage as a patient's medical records. Needs `document_reference:create`
 * (checked here, and again by the gateway when each record is written). The files themselves are checked against
 * file storage before anything is written.
 */
export const uploadMedicalRecordsAction = permissionAction("document_reference:create")
  .metadata({ name: "patients.medicalRecords.upload" })
  .inputSchema(UploadMedicalRecordsSchema)
  .action(async ({ parsedInput }) => uploadMedicalRecordsController(parsedInput));
