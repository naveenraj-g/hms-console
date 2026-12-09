import { MEGABYTE, type FileRules } from "@/modules/shared/entities/files";

/** The file that goes with a report (the signed PDF or the key images). The server puts the same limits in the upload token. */
export const REPORT_FILE_RULES: FileRules = {
  mimeTypes: ["application/pdf", "image/jpeg", "image/png"],
  maxSizeBytes: 10 * MEGABYTE,
  maxFiles: 1,
};

/** Who may open a report's file: the laboratory desks, and the doctors the reports are for. */
export const REPORT_FILE_READERS = ["laboratory-pathology:read", "laboratory-radiology:read", "practitioner-appointments:read", "practitioner-inpatients:read"] as const;
/** Who may upload one. */
export const REPORT_FILE_WRITERS = ["laboratory-pathology:read", "laboratory-radiology:read"] as const;
