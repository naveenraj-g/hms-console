"use client";

import { useEffect } from "react";
import { useTranslations } from "next-intl";
import { FileDropzone, FileUploadProvider, useFileUploads } from "@/modules/shared/client/filenest";
import { REPORT_FILE_RULES } from "../entities/report-file";

/** The file chosen for a report, once FileNest has stored it. */
export interface ReportFile {
  name: string;
  type: string;
  size: number;
  fileId: string;
}

export interface FileConfig {
  projectId: string;
  baseUrl: string;
}

function Uploader({ onChange }: { onChange: (file: ReportFile | null, busy: boolean) => void }) {
  const uploads = useFileUploads(REPORT_FILE_RULES);
  const { items, isUploading, uploadAll } = uploads;
  const staged = items.some((item) => item.state === "staged");
  const stored = items.find((item) => item.state === "uploaded")?.uploaded ?? null;

  // A file starts uploading as soon as it is chosen; the report waits for it.
  useEffect(() => {
    if (staged && !isUploading) void uploadAll();
  }, [staged, isUploading, uploadAll]);

  const fileId = stored?.id;
  useEffect(() => {
    onChange(
      stored
        ? {
            name: stored.filename,
            type: stored.contentType,
            size: stored.sizeBytes,
            fileId: stored.id,
          }
        : null,
      isUploading || staged,
    );
    // The callback is the parent's setter and may change on every render; only what was uploaded matters here.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [fileId, isUploading, staged]);

  return <FileDropzone uploads={uploads} />;
}

/**
 * The upload box for a report's file. It is hidden away when file storage is not set up, so the report can still be
 * released without a file.
 */
export function ReportFileField({ fileConfig, onChange }: { fileConfig: FileConfig | null; onChange: (file: ReportFile | null, busy: boolean) => void }) {
  const t = useTranslations("laboratory.bench.report");
  if (!fileConfig) return <p className="text-xs text-muted-foreground">{t("fileUnavailable")}</p>;
  return (
    <FileUploadProvider projectId={fileConfig.projectId} baseUrl={fileConfig.baseUrl} tokenUrl="/api/laboratory/reports/upload-token">
      <Uploader onChange={onChange} />
    </FileUploadProvider>
  );
}
