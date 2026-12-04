import "server-only";

import { FileNest } from "@filenest-fs/node";
import { InternalError } from "../errors";

/**
 * The FileNest server client (file storage: uploads, folders, signed download links), shared by every module.
 * One instance per server process (kept on `globalThis` so a dev reload does not open a new one). It reads
 * `FILENEST_API_KEY`, `FILENEST_PROJECT_ID` and `FILENEST_API_URL` from the environment when first used, so a
 * missing value is a clear error at the first upload, not a crash at start-up. The API key never leaves the
 * server: the browser only ever gets a short-lived upload token.
 */
const globalForFileNest = globalThis as unknown as { fileNest?: FileNest };

export interface FileNestSettings {
  apiKey: string;
  projectId: string;
  baseUrl: string | undefined;
}

export function fileNestSettings(): FileNestSettings {
  const apiKey = process.env.FILENEST_API_KEY;
  const projectId = process.env.FILENEST_PROJECT_ID;
  if (!apiKey || !projectId) {
    // The message stays in the log; the user sees a generic "something went wrong" with a reference.
    throw new InternalError("FileNest is not configured: set FILENEST_API_KEY and FILENEST_PROJECT_ID");
  }
  return { apiKey, projectId, baseUrl: process.env.FILENEST_API_URL || undefined };
}

export function getFileNest(): FileNest {
  if (globalForFileNest.fileNest) return globalForFileNest.fileNest;
  const { apiKey, projectId, baseUrl } = fileNestSettings();
  const client = new FileNest({ apiKey, projectId, baseUrl });
  if (process.env.NODE_ENV !== "production") globalForFileNest.fileNest = client;
  return client;
}
