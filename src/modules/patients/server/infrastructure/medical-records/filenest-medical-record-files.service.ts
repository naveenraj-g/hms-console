import { createUploadToken, folderPath, getFileUrl, verifyFilesInFolder } from "@/modules/shared/server/filenest";
import type { UploadedFile } from "@/modules/shared/entities/files";
import { MEDICAL_RECORD_RULES } from "../../../entities/medical-record";
import type { MedicalRecordFilesService, MedicalRecordUploadToken } from "../../domain/medical-record-files.service";

/**
 * Where a patient's medical records go in FileNest: `<organisation>/patients/<patient id>/medical-records`, so one
 * patient's files never share a folder with another's, and one organisation's never with another's. The folder
 * is decided here, from values the server has checked, never from anything the browser sent.
 */
const folderFor = (patientId: string, orgId: string | null) =>
  orgId ? folderPath(orgId, "patients", patientId, "medical-records") : folderPath("patients", patientId, "medical-records");

export class FileNestMedicalRecordFilesService implements MedicalRecordFilesService {
  async createUploadToken({ patientId, userId, orgId }: { patientId: string; userId: string; orgId: string | null }): Promise<MedicalRecordUploadToken> {
    const token = await createUploadToken({
      folder: folderFor(patientId, orgId),
      ownerUserId: userId,
      ownerOrgId: orgId,
      allowedMimeTypes: MEDICAL_RECORD_RULES.mimeTypes,
      maxSizeBytes: MEDICAL_RECORD_RULES.maxSizeBytes,
      maxFiles: MEDICAL_RECORD_RULES.maxFiles,
      metadata: { purpose: "medical-record", patientId },
    });
    return { token: token.token, expiresAt: token.expiresAt };
  }

  verifyFiles(patientId: string, fileIds: readonly string[], orgId: string | null): Promise<UploadedFile[]> {
    return verifyFilesInFolder(folderFor(patientId, orgId), fileIds);
  }

  getFileUrl(fileId: string, disposition: "inline" | "attachment") {
    return getFileUrl(fileId, { disposition });
  }
}
