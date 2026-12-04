import { z } from "zod";
import { CodeableConceptSchema, emptyCodeableConcept } from "@/modules/shared/entities/fhir";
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

/**
 * The kinds of document the front office picks from, as LOINC document-type codes (the display is LOINC's own
 * English name, stored with the code). A short list on purpose: FHIR's own "Document Type" value set is the whole
 * of LOINC's document ontology, which is not loaded on the FHIR server and is far more than a front desk needs.
 * `key` is the message key of the name shown to the user; anything else is typed in the free-text box next to it.
 */
export const MEDICAL_RECORD_TYPE_SYSTEM = "http://loinc.org";
export const MEDICAL_RECORD_TYPES = [
  { key: "consultation", code: "11488-4", display: "Consultation note" },
  { key: "referral", code: "57133-1", display: "Referral note" },
  { key: "discharge", code: "18842-5", display: "Discharge summary" },
  { key: "imaging", code: "18748-4", display: "Diagnostic imaging study" },
  { key: "laboratory", code: "11502-2", display: "Laboratory report" },
  { key: "pathology", code: "11526-1", display: "Pathology study" },
  { key: "history", code: "34117-2", display: "History and physical note" },
  { key: "progress", code: "11506-3", display: "Progress note" },
  { key: "operative", code: "11504-8", display: "Surgical operation note" },
  { key: "episode", code: "34133-9", display: "Summary of episode note" },
  { key: "immunization", code: "11369-6", display: "History of immunization note" },
  { key: "prescription", code: "57833-6", display: "Prescription for medication" },
  { key: "letter", code: "51852-2", display: "Letter" },
] as const;

/** FileNest file ids are plain tokens; anything with a slash, colon or space is not one (an old record may hold a real URL). */
export const FILE_ID_PATTERN = /^[A-Za-z0-9_-]{6,80}$/;
export const isFileId = (value: string) => FILE_ID_PATTERN.test(value);

/** A date as a date picker gives it ("2026-05-17"), or empty. */
const dateOnly = z.string().trim().regex(/^(\d{4}-\d{2}-\d{2})?$/, "validation.invalidFormat");

/** What the user fills in for a batch of files; it applies to every file in the batch. */
export const MedicalRecordDetailsSchema = z.object({
  /** What kind of document it is (a code from the value set, and/or free text). */
  type: CodeableConceptSchema,
  description: z.string().trim().max(500),
  /** When the original document was made (not when it was uploaded). */
  recordDate: dateOnly,
});
export type TMedicalRecordDetails = z.infer<typeof MedicalRecordDetailsSchema>;

export const emptyMedicalRecordDetails = (): TMedicalRecordDetails => ({ type: emptyCodeableConcept(), description: "", recordDate: "" });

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
