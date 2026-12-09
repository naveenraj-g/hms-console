"use client";

import { useState, type FormEvent } from "react";
import { useTranslations } from "next-intl";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import type { ReleasedReport } from "@/modules/shared/entities/diagnostics/order";
import { ReportFileField, type FileConfig, type ReportFile } from "./report-file-field";

export interface Amendment {
  conclusion: string;
  reason: string;
  reportedBy: string;
  file?: ReportFile;
}

/**
 * Correcting a released report. Nothing is overwritten: the correction is a new report that replaces the old one, and
 * the doctor can still see what was said before and why it changed.
 */
export function AmendDialog({
  report,
  operator,
  fileConfig,
  onClose,
  onAmend,
}: {
  report: ReleasedReport | null;
  operator: string;
  fileConfig: FileConfig | null;
  onClose: () => void;
  onAmend: (earlier: ReleasedReport, change: Amendment) => void;
}) {
  return (
    <Dialog open={report !== null} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="max-h-[85vh] overflow-y-auto sm:max-w-lg">
        {report ? <AmendForm report={report} operator={operator} fileConfig={fileConfig} onClose={onClose} onAmend={onAmend} /> : null}
      </DialogContent>
    </Dialog>
  );
}

function AmendForm({
  report,
  operator,
  fileConfig,
  onClose,
  onAmend,
}: {
  report: ReleasedReport;
  operator: string;
  fileConfig: FileConfig | null;
  onClose: () => void;
  onAmend: (earlier: ReleasedReport, change: Amendment) => void;
}) {
  const t = useTranslations("laboratory.bench.amend");
  // A preliminary report is finalised, not corrected, so no reason is asked.
  const finalising = report.report.status === "preliminary";
  const td = useTranslations("diagnostics");
  const [conclusion, setConclusion] = useState(report.report.conclusion);
  const [reason, setReason] = useState("");
  const [reportedBy, setReportedBy] = useState(operator);
  const [file, setFile] = useState<ReportFile | null>(null);
  const [busy, setBusy] = useState(false);

  const submit = (event: FormEvent) => {
    event.preventDefault();
    onAmend(report, {
      conclusion,
      reason,
      reportedBy,
      ...(file ? { file } : {}),
    });
  };

  return (
    <form onSubmit={submit} className="flex flex-col gap-4">
      <DialogHeader>
        <DialogTitle>{t(finalising ? "finaliseTitle" : "title")}</DialogTitle>
        <DialogDescription>{t(finalising ? "finaliseDescription" : "description")}</DialogDescription>
      </DialogHeader>
      <label className="flex flex-col gap-1.5 text-sm font-medium">
        {td(report.discipline === "radiology" ? "impression" : "summary")}
        <Textarea required value={conclusion} maxLength={4000} rows={5} onChange={(event) => setConclusion(event.target.value)} className="font-normal" />
      </label>
      {finalising ? null : (
        <label className="flex flex-col gap-1.5 text-sm font-medium">
          {t("reason")}
          <Textarea required value={reason} maxLength={500} rows={2} placeholder={t("reasonHint")} onChange={(event) => setReason(event.target.value)} className="font-normal" />
        </label>
      )}
      <div className="flex flex-col gap-1.5 text-sm font-medium">
        {t("file")}
        <ReportFileField
          fileConfig={fileConfig}
          onChange={(next, uploading) => {
            setFile(next);
            setBusy(uploading);
          }}
        />
      </div>
      <label className="flex flex-col gap-1.5 text-sm font-medium">
        {t("reportedBy")}
        <Input required value={reportedBy} maxLength={80} onChange={(event) => setReportedBy(event.target.value)} className="font-normal" />
      </label>
      <DialogFooter>
        <Button type="button" variant="outline" onClick={onClose}>
          {t("cancel")}
        </Button>
        <Button type="submit" disabled={busy || !conclusion.trim() || (!finalising && !reason.trim()) || !reportedBy.trim()}>
          {t(finalising ? "finaliseSave" : "save")}
        </Button>
      </DialogFooter>
    </form>
  );
}
