/**
 * Files kept in FileNest (file storage), as the rest of the app sees them. Framework-free: used by the browser
 * (what an upload gives back) and the server (what a check against FileNest gives back).
 */

/** A file stored in FileNest. `id` is what a record keeps (for example a DocumentReference attachment). */
export interface UploadedFile {
  id: string;
  filename: string;
  contentType: string;
  sizeBytes: number;
}

/** What a kind of upload accepts. The server enforces it (in the upload token); the browser only uses it to say no early. */
export interface FileRules {
  /** Allowed MIME types, exactly (for example "application/pdf"). */
  mimeTypes: readonly string[];
  maxSizeBytes: number;
  /** Most files in one batch. */
  maxFiles: number;
}

export const MEGABYTE = 1024 * 1024;
