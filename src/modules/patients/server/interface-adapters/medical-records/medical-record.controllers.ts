import "server-only";

import { getActor } from "@/modules/shared/server/auth/actor";
import { getRequestIamContext } from "@/modules/shared/server/auth/iam-context";
import type { MedicalRecordResult, TUploadMedicalRecords } from "../../../entities/medical-record";
import type { MedicalRecordUploadToken } from "../../domain/medical-record-files.service";
import { patients } from "../../di";

/** The organisation the user is working in, which is part of where their files are kept. */
const activeOrganisation = async () => (await getRequestIamContext())?.activeOrganizationId ?? null;

/** Entry point for the upload route: a token to upload this patient's medical-record files. */
export async function createMedicalRecordUploadTokenController(patientId: string): Promise<MedicalRecordUploadToken> {
  return patients("CreateMedicalRecordUploadToken")(await getActor(), { patientId, orgId: await activeOrganisation() });
}

/** Entry point for the upload action: save the uploaded files as records, one result per file. */
export async function uploadMedicalRecordsController(input: TUploadMedicalRecords): Promise<MedicalRecordResult[]> {
  return patients("UploadMedicalRecords")(await getActor(), input, await activeOrganisation());
}

/** Entry point for the file route: a signed link to one file of a record. */
export async function getMedicalRecordFileUrlController(input: { documentId: string; index: number; disposition: "inline" | "attachment" }) {
  return patients("GetMedicalRecordFileUrl")(await getActor(), input);
}
