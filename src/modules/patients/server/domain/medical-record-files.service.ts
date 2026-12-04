import type { UploadedFile } from "@/modules/shared/entities/files";

/** A short-lived permission to upload straight to file storage, with what the storage will enforce. */
export interface MedicalRecordUploadToken {
  token: string;
  expiresAt: string;
}

/** The file storage a patient's medical records live in (the "port"; FileNest implements it). */
export interface MedicalRecordFilesService {
  /** A token that only allows medical-record files into this patient's folder. */
  createUploadToken(input: { patientId: string; userId: string; orgId: string | null }): Promise<MedicalRecordUploadToken>;
  /** The files, as stored; each must be usable and in this patient's folder (otherwise a validation error). */
  verifyFiles(patientId: string, fileIds: readonly string[], orgId: string | null): Promise<UploadedFile[]>;
  /** A signed link to open or download one file. */
  getFileUrl(fileId: string, disposition: "inline" | "attachment"): Promise<{ url: string; expiresAt: string }>;
}
