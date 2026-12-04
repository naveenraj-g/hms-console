"use client";

import { useCallback, useRef, useState } from "react";
import { useFileNest } from "@filenest-fs/react";
import type { FileRules, UploadedFile } from "@/modules/shared/entities/files";

export type FileItemState = "staged" | "uploading" | "uploaded" | "failed";

export interface FileItem {
  id: string;
  file: File;
  state: FileItemState;
  /** 0 to 100 while uploading. */
  progress: number;
  /** What FileNest stored, once uploaded. */
  uploaded?: UploadedFile;
}

/** Why a chosen file was not added to the list. */
export interface FileProblem {
  name: string;
  reason: "type" | "size" | "count" | "duplicate";
}

/** How many files upload at the same time. */
const PARALLEL_UPLOADS = 3;

/**
 * The files a user picked for an upload: add, remove, upload (each with its own progress and result) and try
 * again for the ones that failed. It only runs the browser side; it needs a `FileUploadProvider` above it. A
 * file is "uploaded" when FileNest has stored it, which is not yet the same as saved on a record: the caller
 * saves the record, then `discard`s the files it saved.
 */
export function useFileUploads(rules: FileRules) {
  const { upload } = useFileNest();
  const [items, setItems] = useState<FileItem[]>([]);
  const [problems, setProblems] = useState<FileProblem[]>([]);
  // The latest list, readable inside async work (state would be stale there).
  const latest = useRef<FileItem[]>([]);

  const commit = useCallback((update: (previous: FileItem[]) => FileItem[]) => {
    latest.current = update(latest.current);
    setItems(latest.current);
  }, []);
  const patch = useCallback((id: string, changes: Partial<FileItem>) => commit((previous) => previous.map((item) => (item.id === id ? { ...item, ...changes } : item))), [commit]);

  /** Adds files to the list, leaving out (and reporting) the ones the rules do not allow. */
  const add = useCallback(
    (files: File[]) => {
      const rejected: FileProblem[] = [];
      const accepted: FileItem[] = [];
      let count = latest.current.length;
      for (const file of files) {
        if (!rules.mimeTypes.includes(file.type)) rejected.push({ name: file.name, reason: "type" });
        else if (file.size > rules.maxSizeBytes) rejected.push({ name: file.name, reason: "size" });
        else if ([...latest.current, ...accepted].some((item) => item.file.name === file.name && item.file.size === file.size)) rejected.push({ name: file.name, reason: "duplicate" });
        else if (count >= rules.maxFiles) rejected.push({ name: file.name, reason: "count" });
        else {
          count += 1;
          accepted.push({ id: `${file.name}-${file.size}-${crypto.randomUUID()}`, file, state: "staged", progress: 0 });
        }
      }
      setProblems(rejected);
      if (accepted.length > 0) commit((previous) => [...previous, ...accepted]);
    },
    [commit, rules],
  );

  const remove = useCallback((id: string) => commit((previous) => previous.filter((item) => item.id !== id || item.state === "uploading")), [commit]);

  /** Forgets files, for example the ones that were saved on a record. */
  const discard = useCallback((ids: readonly string[]) => commit((previous) => previous.filter((item) => !ids.includes(item.uploaded?.id ?? item.id))), [commit]);

  const clear = useCallback(() => {
    setProblems([]);
    commit(() => []);
  }, [commit]);

  /** Uploads every file that is waiting or failed. Resolves, once all have finished, with every file stored so far. */
  const uploadAll = useCallback(async (): Promise<UploadedFile[]> => {
    setProblems([]);
    const queue = latest.current.filter((item) => item.state === "staged" || item.state === "failed");
    for (const item of queue) patch(item.id, { state: "uploading", progress: 0 });

    async function worker() {
      for (let item = queue.shift(); item; item = queue.shift()) {
        try {
          const stored = await upload(item.file, { onProgress: (progress) => patch(item.id, { progress: progress.percentage }) });
          patch(item.id, {
            state: "uploaded",
            progress: 100,
            uploaded: { id: stored.id, filename: stored.filename, contentType: stored.contentType, sizeBytes: stored.sizeBytes },
          });
        } catch (error) {
          // The row only says "failed"; the reason (a blocked origin, a refused token...) goes to the console for whoever looks.
          console.error(`[upload] ${item.file.name} failed:`, error);
          patch(item.id, { state: "failed" });
        }
      }
    }
    await Promise.all(Array.from({ length: PARALLEL_UPLOADS }, worker));
    return latest.current.flatMap((item) => (item.state === "uploaded" && item.uploaded ? [item.uploaded] : []));
  }, [patch, upload]);

  return {
    items,
    problems,
    rules,
    add,
    remove,
    discard,
    clear,
    uploadAll,
    isUploading: items.some((item) => item.state === "uploading"),
    /** Files that still need uploading (new, or failed before). */
    waiting: items.filter((item) => item.state === "staged" || item.state === "failed").length,
    /** Files stored in FileNest. */
    uploadedCount: items.filter((item) => item.state === "uploaded").length,
  };
}

export type FileUploads = ReturnType<typeof useFileUploads>;
