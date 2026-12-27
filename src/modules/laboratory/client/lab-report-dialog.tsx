"use client";

import { useEffect, useRef, useState } from "react";
import { DownloadIcon, PrinterIcon } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { useDateTime } from "@/modules/shared/client/datetime/use-date-time";
import { PAPER_CSS, printPaper } from "@/modules/shared/client/paper/paper";
import { CLINIC } from "@/modules/shared/entities/clinic";
import { humanizeCode } from "@/modules/shared/entities/humanize";
import type { LabReportView } from "../entities/lab-report-view";

/** What belongs to the report paper only; the page, header and stamp styles are the shared paper's. */
const REPORT_CSS = `
.lab-h{margin:1.25rem 0 .4rem;padding-bottom:.25rem;border-bottom:1px solid var(--rule);font-size:.85rem;font-weight:650;color:var(--accent)}
.lab-title{margin:1rem 0 0;font-size:1.15rem;font-weight:650;line-height:1.3}
.lab-grid{display:grid;grid-template-columns:1fr 1fr;gap:.3rem 1.5rem;margin:.4rem 0 0}
.lab-grid p{margin:0;display:flex;gap:.5rem}
.lab-grid .k{flex:none;min-width:6.5rem;font-size:.82rem;color:var(--muted)}
.lab-grid .wide{grid-column:1/-1}
.lab-flag{font-weight:700;color:#b42318}
.lab-text{margin:.3rem 0 0;white-space:pre-wrap}
.lab-sub{margin:.6rem 0 .1rem;font-size:.82rem;font-weight:600;color:var(--muted)}
.lab-legend{margin:.5rem 0 0;font-size:.75rem;color:var(--muted)}
.paper .lab-num{white-space:nowrap}
@media (max-width:30rem){.lab-grid{display:block}}
`;

type Load = { state: "loading" } | { state: "failed" } | { state: "ready"; report: LabReportView };

/** Reads the released report from the server, once, while the dialog is open. */
function useReport(orderId: string): Load {
  const [load, setLoad] = useState<Load>({ state: "loading" });
  useEffect(() => {
    const controller = new AbortController();
    fetch(`/api/laboratory/orders/${encodeURIComponent(orderId)}/report`, { signal: controller.signal })
      .then(async (response) => {
        if (!response.ok) throw new Error("failed");
        const body = (await response.json()) as { entity: LabReportView };
        setLoad({ state: "ready", report: body.entity });
      })
      .catch((error: unknown) => {
        if (!(error instanceof DOMException && error.name === "AbortError")) setLoad({ state: "failed" });
      });
    return () => controller.abort();
  }, [orderId]);
  return load;
}

function Row({ label, children }: { label: string; children: React.ReactNode }) {
  if (!children) return null;
  return (
    <p>
      <span className="k">{label}</span>
      <span>{children}</span>
    </p>
  );
}

/** The report itself: who and what, the sample or scan, every value against its range, and the doctor's summary. */
function ReportPaper({ report }: { report: LabReportView }) {
  const t = useTranslations("laboratory.report");
  const flags = useTranslations("laboratory.work.results.flag");
  const clock = useDateTime();
  const { patient, sample, scan } = report;
  const radiology = report.discipline === "radiology";
  const who = [patient.identifier, patient.gender ? humanizeCode(patient.gender) : "", patient.age ? t("ageYears", { age: patient.age }) : ""].filter(Boolean).join(" · ");

  return (
    <article className="paper">
      <header className="paper-head">
        <div>
          <p className="paper-clinic">{CLINIC.name}</p>
          {CLINIC.addressLines.map((line) => (
            <p key={line} className="paper-small">
              {line}
            </p>
          ))}
          <p className="paper-small">{t("phone", { phone: CLINIC.phoneDisplay })}</p>
        </div>
        <div className="paper-id">
          <h2>{radiology ? t("paperRadiology") : t("paperLab")}</h2>
          <p>{t("reportNo", { number: report.reportNumber })}</p>
        </div>
      </header>

      <section className="paper-meta">
        <div>
          <h3>{t("patient")}</h3>
          <p className="paper-name">{patient.name}</p>
          {who ? <p className="paper-small">{who}</p> : null}
          <h3 style={{ marginTop: ".75rem" }}>{t("orderedBy")}</h3>
          <p>{report.doctor || "-"}</p>
          {report.orderedAt ? <p className="paper-small">{t("orderedOn")} {clock.dateTime(report.orderedAt)}</p> : null}
        </div>
        <div className="paper-state">
          {report.status === "final" ? <span className="paper-stamp">{t("final")}</span> : <p className="paper-wait">{t("preliminary")}</p>}
          <p className="paper-small">{t("releasedBy", { name: report.by || "-", time: report.issuedAt ? clock.dateTime(report.issuedAt) : "-" })}</p>
        </div>
      </section>

      <h3 className="lab-title">{report.test}</h3>
      {report.officialName ? <p className="paper-small">{`${report.officialName} · LOINC ${report.testCode}`}</p> : null}
      <div className="lab-grid">
        <Row label={t("priority")}>{report.priority ? humanizeCode(report.priority) : ""}</Row>
        <Row label={t("reason")}>{report.reason}</Row>
        <Row label={t("instruction")}>{report.instruction}</Row>
      </div>

      {sample ? (
        <>
          <h3 className="lab-h">{t("sample")}</h3>
          <div className="lab-grid">
            <Row label={t("sampleType")}>{sample.type}</Row>
            <Row label={t("sampleId")}>{sample.id}</Row>
            <Row label={t("takenAt")}>{sample.collectedAt ? clock.dateTime(sample.collectedAt) : ""}</Row>
            <Row label={t("takenBy")}>{sample.by}</Row>
            <Row label={t("volume")}>{sample.volume}</Row>
            <Row label={t("tube")}>{sample.container}</Row>
            <Row label={t("method")}>{sample.method}</Row>
            <Row label={t("note")}>{sample.note}</Row>
          </div>
        </>
      ) : null}

      {scan ? (
        <>
          <h3 className="lab-h">{t("scan")}</h3>
          <div className="lab-grid">
            <Row label={t("modality")}>{scan.modality}</Row>
            <Row label={t("scanAt")}>{scan.startedAt ? clock.dateTime(scan.startedAt) : ""}</Row>
            <Row label={t("bodyPart")}>{scan.bodyPart}</Row>
            <Row label={t("contrast")}>{scan.contrast}</Row>
            <Row label={t("note")}>{scan.note}</Row>
          </div>
        </>
      ) : null}

      <h3 className="lab-h">{radiology ? t("findings") : t("results")}</h3>
      {radiology ? (
        report.results.map((item) => (
          <div key={item.analyte}>
            <p className="lab-sub">{item.analyte}</p>
            <p className="lab-text">{item.value}</p>
          </div>
        ))
      ) : (
        <>
          <table>
            <thead>
              <tr>
                <th scope="col">{t("analyte")}</th>
                <th scope="col">{t("value")}</th>
                <th scope="col">{t("range")}</th>
                <th scope="col">{t("flag")}</th>
              </tr>
            </thead>
            <tbody>
              {report.results.map((item) => (
                <tr key={item.analyte}>
                  <td>{item.analyte}</td>
                  <td className="lab-num">
                    <strong>{[item.value, item.unit].filter(Boolean).join(" ")}</strong>
                  </td>
                  <td className="lab-num">{item.range || "-"}</td>
                  <td className={item.flag ? "lab-flag" : undefined}>{item.flag ? flags(item.flag) : ""}</td>
                </tr>
              ))}
            </tbody>
          </table>
          <p className="lab-legend">{t("flagsNote")}</p>
        </>
      )}
      {report.remark ? (
        <p className="lab-text">
          <strong>{t("remark")}:</strong> {report.remark}
        </p>
      ) : null}

      <h3 className="lab-h">{radiology ? t("impression") : t("summary")}</h3>
      <p className="lab-text">{report.conclusion || t("noSummary")}</p>
    </article>
  );
}

/** "View report": the released report as a page of paper in a dialog, to read, print or save as a PDF. */
export function LabReportDialog({ orderId, test, onClose }: { orderId: string; test: string; onClose: () => void }) {
  const t = useTranslations("laboratory.report");
  const locale = useLocale();
  const load = useReport(orderId);
  const paper = useRef<HTMLDivElement>(null);
  const print = () => {
    if (paper.current) printPaper(paper.current, t("fileName", { test }), locale);
  };

  return (
    <Dialog open onOpenChange={(open) => (open ? null : onClose())}>
      <DialogContent className="sm:max-w-3xl">
        <DialogHeader>
          <DialogTitle>{t("title", { test })}</DialogTitle>
          <DialogDescription>{t("description")}</DialogDescription>
        </DialogHeader>
        <div className="max-h-[65vh] min-h-40 overflow-auto rounded-lg border bg-muted/40 p-3">
          {load.state === "loading" ? <p className="p-6 text-center text-sm text-muted-foreground">{t("loading")}</p> : null}
          {load.state === "failed" ? (
            <p role="alert" className="p-6 text-center text-sm text-destructive">
              {t("loadFailed")}
            </p>
          ) : null}
          {load.state === "ready" ? (
            <div ref={paper}>
              <style>{PAPER_CSS + REPORT_CSS}</style>
              <ReportPaper report={load.report} />
            </div>
          ) : null}
        </div>
        <p className="text-xs text-muted-foreground">{t("downloadHint")}</p>
        <DialogFooter>
          <Button type="button" variant="outline" onClick={onClose}>
            {t("close")}
          </Button>
          <Button type="button" variant="outline" disabled={load.state !== "ready"} onClick={print}>
            <DownloadIcon aria-hidden="true" />
            {t("download")}
          </Button>
          <Button type="button" disabled={load.state !== "ready"} onClick={print}>
            <PrinterIcon aria-hidden="true" />
            {t("print")}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
