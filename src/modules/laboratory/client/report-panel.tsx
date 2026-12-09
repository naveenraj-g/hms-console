"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { testName, type Discipline, type LabOrder } from "@/modules/shared/entities/diagnostics/order";
import { ReportFileField, type FileConfig, type ReportFile } from "./report-file-field";

/**
 * The report: which finished tests it covers (all of them unless unticked), the summary and an optional file. Tests
 * still in progress can go in a later report.
 */
export function ReportPanel({
  discipline,
  ready,
  pending,
  operator,
  fileConfig,
  onRelease,
}: {
  discipline: Discipline;
  ready: LabOrder[];
  pending: number;
  /** Who was last at this desk, offered as the reporter. */
  operator: string;
  fileConfig: FileConfig | null;
  onRelease: (orders: LabOrder[], conclusion: string, reportedBy: string, file: ReportFile | null, preliminary: boolean) => void;
}) {
  const t = useTranslations("laboratory.bench.report");
  const td = useTranslations("diagnostics");
  const [left, setLeft] = useState<Record<string, boolean>>({});
  const [conclusion, setConclusion] = useState("");
  const [file, setFile] = useState<ReportFile | null>(null);
  const [busy, setBusy] = useState(false);
  const [preliminary, setPreliminary] = useState(false);
  const [reportedBy, setReportedBy] = useState<string | null>(null);
  // The upload box starts again after each release.
  const [fileKey, setFileKey] = useState(0);
  const [confirming, setConfirming] = useState(false);
  const reporter = reportedBy ?? operator;
  const chosen = ready.filter((order) => !left[order.request.id]);
  const conclusionLabel = td(discipline === "radiology" ? "impression" : "summary");

  const release = () => {
    onRelease(chosen, conclusion, reporter, file, preliminary);
    setConfirming(false);
    setLeft({});
    setConclusion("");
    setFile(null);
    setFileKey((key) => key + 1);
    setPreliminary(false);
  };

  return (
    <aside aria-label={t("title")} className="flex min-w-0 flex-col gap-3 rounded-xl border bg-card p-4 @min-[52rem]/bench:sticky @min-[52rem]/bench:top-18">
      <h2 className="font-semibold">{t("title")}</h2>
      {ready.length === 0 ? (
        <p className="text-sm text-muted-foreground">{t(discipline === "radiology" ? "nothingRadiology" : "nothing")}</p>
      ) : (
        <>
          <ul className="flex flex-col gap-1.5">
            {ready.map((order) => (
              <li key={order.request.id}>
                <label className="flex items-center gap-2 text-sm">
                  <Checkbox checked={!left[order.request.id]} onCheckedChange={(checked) => setLeft({ ...left, [order.request.id]: !checked })} />
                  {testName(order)}
                </label>
              </li>
            ))}
          </ul>
          <label className="flex flex-col gap-1.5 text-sm font-medium">
            {conclusionLabel}
            <Textarea
              value={conclusion}
              maxLength={4000}
              rows={5}
              placeholder={t("conclusionHint")}
              onChange={(event) => setConclusion(event.target.value)}
              className="font-normal"
            />
          </label>
          <div className="flex flex-col gap-1.5 text-sm font-medium">
            {t("file")}
            <ReportFileField
              key={fileKey}
              fileConfig={fileConfig}
              onChange={(next, uploading) => {
                setFile(next);
                setBusy(uploading);
              }}
            />
          </div>
          <label className="flex flex-col gap-1.5 text-sm font-medium">
            {t("reportedBy")}
            <Input value={reporter} maxLength={80} placeholder={t("reportedByHint")} onChange={(event) => setReportedBy(event.target.value)} className="font-normal" />
          </label>
          <label className="flex items-start gap-2 text-sm">
            <Checkbox checked={preliminary} onCheckedChange={(checked) => setPreliminary(Boolean(checked))} className="mt-0.5" />
            <span className="flex flex-col">
              <span className="font-medium">{t("preliminary")}</span>
              <span className="text-xs text-muted-foreground">{t("preliminaryHint")}</span>
            </span>
          </label>
          <Button type="button" size="lg" disabled={chosen.length === 0 || !conclusion.trim() || !reporter.trim() || busy} onClick={() => setConfirming(true)}>
            {t("release")}
          </Button>
        </>
      )}
      {pending > 0 ? <p className="text-xs text-muted-foreground">{t("pending", { count: pending })}</p> : null}

      <Dialog open={confirming} onOpenChange={setConfirming}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>{t("confirmTitle")}</DialogTitle>
            <DialogDescription>{t(preliminary ? "confirmPreliminary" : "confirmDescription")}</DialogDescription>
          </DialogHeader>
          <p className="text-sm font-medium">{chosen.map(testName).join(", ")}</p>
          {file ? <p className="text-sm text-muted-foreground">{file.name}</p> : null}
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => setConfirming(false)}>
              {t("back")}
            </Button>
            <Button type="button" onClick={release}>
              {t("release")}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </aside>
  );
}
