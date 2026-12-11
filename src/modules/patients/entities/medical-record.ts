import { z } from "zod";
import type { CodeableConcept } from "@/modules/shared/entities/fhir";
import { MEGABYTE, type FileRules } from "@/modules/shared/entities/files";

/**
 * A patient's past medical records: files (scans, reports, discharge letters) kept in FileNest, each described by
 * a FHIR DocumentReference. The record keeps only the file's ID in its attachment; the file is opened through a
 * short-lived signed link that the server asks FileNest for after checking the user may read the record.
 */

/** What the front office may upload. The server puts the same limits in the upload token; the browser only uses them to say no early. */
export const MEDICAL_RECORD_RULES: FileRules = {
  mimeTypes: [
    "application/pdf",
    "image/jpeg",
    "image/png",
    "image/webp",
    "image/tiff",
    "application/dicom",
    "text/plain",
    "application/msword",
    "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  ],
  maxSizeBytes: 50 * MEGABYTE,
  maxFiles: 20,
};

/** FileNest file ids are plain tokens; anything with a slash, colon or space is not one (an old record may hold a real URL). */
export const FILE_ID_PATTERN = /^[A-Za-z0-9_-]{6,80}$/;
export const isFileId = (value: string) => FILE_ID_PATTERN.test(value);

/**
 * The document type of every uploaded record: LOINC 11503-0 "Medical records" (a code of the DocumentReference.type
 * value set), with the same words as text. The server sets it; the screen does not ask for it.
 */
export const MEDICAL_RECORD_TYPE: CodeableConcept = {
  coding: [{ system: "http://loinc.org", code: "11503-0", display: "Medical records" }],
  text: "Medical records",
};

/** What the user fills in for a batch of files; it applies to every file in the batch. */
export const MedicalRecordDetailsSchema = z.object({
  description: z.string().trim().max(500),
});
export type TMedicalRecordDetails = z.infer<typeof MedicalRecordDetailsSchema>;

export const emptyMedicalRecordDetails = (): TMedicalRecordDetails => ({ description: "" });

/** What the server accepts to save uploaded files as records. The names, types and sizes of the files come from FileNest, not from here. */
export const UploadMedicalRecordsSchema = MedicalRecordDetailsSchema.extend({
  patientId: z.string().regex(/^[A-Za-z0-9\-.]{1,64}$/),
  fileIds: z.array(z.string().regex(FILE_ID_PATTERN)).min(1).max(MEDICAL_RECORD_RULES.maxFiles),
});
export type TUploadMedicalRecords = z.infer<typeof UploadMedicalRecordsSchema>;

/** The outcome for one file of a batch: a record was written, or it was refused (the file stays in FileNest for another try). */
export interface MedicalRecordResult {
  fileId: string;
  filename: string;
  /** The new DocumentReference id when saved. */
  documentId?: string;
  /** Present when it was not saved. */
  error?: { code: string; detail?: string };
}
