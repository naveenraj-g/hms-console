"use client";

import { useRef, useState, type DragEvent } from "react";
import { useFormatter, useTranslations } from "next-intl";
import { AlertCircleIcon, CheckCircle2Icon, FileTextIcon, Loader2Icon, PlusIcon, RotateCcwIcon, XIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { MEGABYTE } from "@/modules/shared/entities/files";
import type { FileUploads } from "./use-file-uploads";

/**
 * Where a user adds files (drag them in, or choose them) and sees each one with its size, progress and result.
 * It only shows and edits the list held by `useFileUploads`; starting the upload is the page's button.
 */
export function FileDropzone({ uploads, disabled }: { uploads: FileUploads; disabled?: boolean }) {
  const t = useTranslations("files");
  const format = useFormatter();
  const input = useRef<HTMLInputElement>(null);
  const [dragging, setDragging] = useState(false);
  const { rules, items, problems } = uploads;
  const locked = disabled || uploads.isUploading;
  const size = (bytes: number) => (bytes >= MEGABYTE ? t("megabytes", { value: format.number(bytes / MEGABYTE, { maximumFractionDigits: 1 }) }) : t("kilobytes", { value: format.number(Math.max(1, Math.round(bytes / 1024))) }));

  function onDrop(event: DragEvent<HTMLButtonElement>) {
    event.preventDefault();
    setDragging(false);
    if (!locked) uploads.add(Array.from(event.dataTransfer.files));
  }

  return (
    <div className="space-y-3">
      <input
        ref={input}
        type="file"
        multiple
        hidden
        accept={rules.mimeTypes.join(",")}
        onChange={(event) => {
          uploads.add(Array.from(event.target.files ?? []));
          // So that choosing the same file again still counts as a change.
          event.target.value = "";
        }}
      />
      <button
        type="button"
        disabled={locked}
        onClick={() => input.current?.click()}
        onDragOver={(event) => {
          event.preventDefault();
          if (!locked) setDragging(true);
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={onDrop}
        className={`flex w-full items-center gap-3 rounded-lg border border-dashed px-4 py-5 text-start text-sm transition-colors hover:bg-muted/50 focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none disabled:cursor-not-allowed disabled:opacity-60 ${dragging ? "border-primary bg-muted/50" : "border-input"}`}
      >
        <PlusIcon className="size-5 shrink-0 text-muted-foreground" />
        <span className="flex flex-col">
          <span className="font-medium">{t("add")}</span>
          <span className="text-muted-foreground">{t("limits", { count: rules.maxFiles, size: format.number(rules.maxSizeBytes / MEGABYTE) })}</span>
        </span>
      </button>

      {problems.length > 0 ? (
        <ul role="alert" className="space-y-1 text-sm text-destructive">
          {problems.map((problem, index) => (
            <li key={index}>{t(`problems.${problem.reason}`, { name: problem.name, size: format.number(rules.maxSizeBytes / MEGABYTE), count: rules.maxFiles })}</li>
          ))}
        </ul>
      ) : null}

      {items.length > 0 ? (
        <ul className="space-y-2">
          {items.map((item) => (
            <li key={item.id} className="flex items-center gap-3 rounded-lg border px-3 py-2">
              <FileTextIcon className="size-4 shrink-0 text-muted-foreground" />
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-medium">{item.file.name}</p>
                <p className="text-xs text-muted-foreground">
                  {size(item.file.size)} · {t(`state.${item.state}`)}
                </p>
                {item.state === "uploading" ? <Progress value={item.progress} className="mt-1.5" aria-label={t("progress", { name: item.file.name })} /> : null}
              </div>
              {item.state === "uploading" ? <Loader2Icon className="size-4 shrink-0 animate-spin text-muted-foreground" /> : null}
              {item.state === "uploaded" ? <CheckCircle2Icon className="size-4 shrink-0 text-primary" aria-hidden="true" /> : null}
              {item.state === "failed" ? <AlertCircleIcon className="size-4 shrink-0 text-destructive" aria-hidden="true" /> : null}
              {item.state === "failed" ? (
                <Button type="button" variant="ghost" size="icon-sm" aria-label={t("retry", { name: item.file.name })} disabled={locked} onClick={() => void uploads.uploadAll()}>
                  <RotateCcwIcon />
                </Button>
              ) : null}
              {item.state !== "uploading" ? (
                <Button type="button" variant="ghost" size="icon-sm" aria-label={t("remove", { name: item.file.name })} disabled={disabled} onClick={() => uploads.remove(item.id)}>
                  <XIcon />
                </Button>
              ) : null}
            </li>
          ))}
        </ul>
      ) : null}
    </div>
  );
}
