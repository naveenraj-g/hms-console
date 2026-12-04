import "server-only";

import { FileNestError, type FileRecord, type UploadToken } from "@filenest-fs/node";
import { InternalError, NotFoundError, UpstreamUnavailableError, ValidationError } from "../errors";
import { fileNestSettings, getFileNest } from "./client";

/**
 * What the rest of the app may do with file storage. Every function takes the decisions from the caller (folder,
 * owner, limits), because it is the caller's server code that knows who may upload what where; nothing here
 * reads anything from the browser.
 */

/** A folder path from trusted parts only (ids, fixed words). Anything else could climb out of the intended folder. */
export function folderPath(...segments: string[]): string {
  for (const segment of segments) {
    if (!/^[A-Za-z0-9][A-Za-z0-9_.-]{0,99}$/.test(segment) || segment.includes("..")) {
      throw new ValidationError("Invalid folder name");
    }
  }
  return segments.join("/");
}

/** The settings the browser needs to talk to FileNest (the project id and address; never the API key). */
export function fileNestBrowserConfig(): { projectId: string; baseUrl: string } {
  const { projectId, baseUrl } = fileNestSettings();
  return { projectId, baseUrl: baseUrl ?? "" };
}

/** What FileNest says about a stored file, reduced to what we use. */
export interface StoredFile {
  id: string;
  filename: string;
  contentType: string;
  sizeBytes: number;
}

/** Turns a FileNest SDK failure into one of our errors (the SDK's own messages are not for the user). */
function toAppError(error: unknown): Error {
  const status = (error as { statusCode?: number; status?: number })?.statusCode ?? (error as { status?: number })?.status;
  if (status === 404) return new NotFoundError("File not found");
  if (status === 401 || status === 403) return new InternalError("FileNest refused the API key or the project", error);
  if (error instanceof FileNestError || status) return new UpstreamUnavailableError("FileNest request failed", error, { status });
  return new UpstreamUnavailableError("FileNest could not be reached", error);
}

async function guarded<T>(work: () => Promise<T>): Promise<T> {
  try {
    return await work();
  } catch (error) {
    throw toAppError(error);
  }
}

/** The folder, or null when it does not exist (the SDK throws on 404 although it is documented to return null). */
async function findFolder(path: string) {
  try {
    return await getFileNest().folders.getByPath(path);
  } catch (error) {
    if ((error as { statusCode?: number })?.statusCode === 404) return null;
    throw error;
  }
}

export interface UploadTokenRequest {
  /** Where the files go. Build it with `folderPath(...)` from trusted parts. */
  folder: string;
  ownerUserId: string;
  ownerOrgId?: string | null;
  allowedMimeTypes: readonly string[];
  maxSizeBytes: number;
  maxFiles: number;
  /** Stored on every file uploaded with the token (what it is for, which patient...). */
  metadata?: Record<string, unknown>;
  /** Default 10 minutes. */
  expiresInSeconds?: number;
}

/** A short-lived token the browser uses to upload straight to FileNest, limited to this folder, these types and these sizes. */
export function createUploadToken(request: UploadTokenRequest): Promise<UploadToken> {
  return guarded(async () => {
    const client = getFileNest();
    const folder = (await findFolder(request.folder)) ?? (await client.folders.ensurePath(request.folder));
    return client.uploadTokens.create({
      folderId: folder.id,
      allowedMimeTypes: [...request.allowedMimeTypes],
      maxSize: request.maxSizeBytes,
      maxFiles: request.maxFiles,
      expiresIn: request.expiresInSeconds ?? 600,
      ownerUserId: request.ownerUserId,
      ...(request.ownerOrgId ? { ownerOrgId: request.ownerOrgId } : {}),
      tags: [],
      metadata: request.metadata ?? {},
    });
  });
}

/** FileNest statuses that mean "the file is stored and usable" (a file may still be processing for a moment). */
const USABLE: readonly FileRecord["status"][] = ["ready", "processing"];

/**
 * Checks files the browser says it uploaded: each must exist, be usable and sit in `folder`, so a record can
 * never point at someone else's file or at one that was refused. Returns what FileNest knows about each file
 * (use its name, type and size, not the browser's).
 */
export function verifyFilesInFolder(folder: string, fileIds: readonly string[]): Promise<StoredFile[]> {
  return guarded(async () => {
    const found = await findFolder(folder);
    if (!found) throw new ValidationError("Files not found in the expected folder");
    const files = await Promise.all(fileIds.map((id) => getFileNest().files.get(id)));
    return files.map((file) => {
      if (file.folderId !== found.id || !USABLE.includes(file.status)) {
        throw new ValidationError("A file is not in the expected folder or is not usable", { files: [file.id] });
      }
      return { id: file.id, filename: file.filename, contentType: file.contentType, sizeBytes: file.sizeBytes };
    });
  });
}

/** A signed link to open or download one file. `inline` shows PDFs and images in the browser; `attachment` downloads. */
export function getFileUrl(fileId: string, options: { disposition: "inline" | "attachment"; ttlSeconds?: number }): Promise<{ url: string; expiresAt: string }> {
  return guarded(() => getFileNest().files.getDownloadUrl(fileId, { disposition: options.disposition, ttl: options.ttlSeconds ?? 300 }));
}

/** Removes a file from storage (for example one uploaded but never attached to a record). */
export function deleteFile(fileId: string): Promise<void> {
  return guarded(() => getFileNest().files.delete(fileId));
}
