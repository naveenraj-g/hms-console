"use client";

import { useState } from "react";
import { EyeIcon, FileTextIcon, MoreHorizontalIcon } from "lucide-react";
import { useTranslations } from "next-intl";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { useDateTime } from "@/modules/shared/client/datetime/use-date-time";
import { QuickViewDrawer, ViewField, ViewGrid, ViewSection } from "@/modules/shared/client/quick-view";
import { humanizeCode } from "@/modules/shared/entities/humanize";
import { statusTone } from "@/modules/shared/entities/status-tone";
import type { LabReportView } from "../entities/lab-report-view";
import { LabReportDialog } from "./lab-report-dialog";

/** One released report, laid out to be read: who and what, the values with their flags, the sample, and the summary. */
function ReportDetails({ report }: { report: LabReportView }) {
  const t = useTranslations("laboratory.report");
  const flags = useTranslations("laboratory.work.results.flag");
  const clock = useDateTime();
  const { sample, scan } = report;
  const radiology = report.discipline === "radiology";

  return (
    <div className="@container">
      <ViewSection title={t("overview")}>
        <div className="flex flex-wrap items-center gap-2">
          <h2 className="text-lg font-semibold">{report.test}</h2>
          <Badge variant={statusTone(report.status)}>{humanizeCode(report.status)}</Badge>
        </div>
        {report.officialName ? <p className="text-xs text-muted-foreground">{`${report.officialName} · LOINC ${report.testCode}`}</p> : null}
        <ViewGrid>
          <ViewField label={t("patient")}>{[report.patient.name, report.patient.identifier].filter(Boolean).join(" · ")}</ViewField>
          <ViewField label={t("orderedBy")}>{[report.doctor, report.orderedAt ? clock.shortDateTime(report.orderedAt) : ""].filter(Boolean).join(" · ")}</ViewField>
          <ViewField label={t("released")}>{[report.issuedAt ? clock.dateTime(report.issuedAt) : "", report.by].filter(Boolean).join(" · ")}</ViewField>
          <ViewField label={t("priority")}>{report.priority ? humanizeCode(report.priority) : ""}</ViewField>
          {report.reason ? <ViewField label={t("reason")} wide>{report.reason}</ViewField> : null}
        </ViewGrid>
      </ViewSection>

      <ViewSection title={radiology ? t("impression") : t("summary")}>
        <p className="text-sm whitespace-pre-wrap">{report.conclusion || <span className="text-muted-foreground">{t("noSummary")}</span>}</p>
      </ViewSection>

      <ViewSection title={radiology ? t("findings") : t("results")}>
        {radiology ? (
          <div className="flex flex-col gap-3">
            {report.results.map((item) => (
              <div key={item.analyte} className="flex flex-col gap-0.5">
                <h3 className="text-xs font-medium text-muted-foreground">{item.analyte}</h3>
                <p className="text-sm whitespace-pre-wrap">{item.value}</p>
              </div>
            ))}
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="text-left text-xs text-muted-foreground">
                  <th className="py-1 pe-3 font-medium">{t("analyte")}</th>
                  <th className="py-1 pe-3 font-medium">{t("value")}</th>
                  <th className="py-1 pe-3 font-medium">{t("range")}</th>
                  <th className="py-1 font-medium">{t("flag")}</th>
                </tr>
              </thead>
              <tbody>
                {report.results.map((item) => (
                  <tr key={item.analyte} className="border-t">
                    <td className="py-1.5 pe-3">{item.analyte}</td>
                    <td className="py-1.5 pe-3 font-medium whitespace-nowrap">{[item.value, item.unit].filter(Boolean).join(" ")}</td>
                    <td className="py-1.5 pe-3 whitespace-nowrap text-muted-foreground">{item.range || "-"}</td>
                    <td className="py-1.5">{item.flag ? <Badge variant="destructive">{flags(item.flag)}</Badge> : null}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        {report.remark ? (
          <p className="text-sm">
            <span className="text-muted-foreground">{t("remark")}: </span>
            {report.remark}
          </p>
        ) : null}
      </ViewSection>

      {scan ? (
        <ViewSection title={t("scan")}>
          <ViewGrid>
            <ViewField label={t("modality")}>{scan.modality}</ViewField>
            <ViewField label={t("scanAt")}>{scan.startedAt ? clock.dateTime(scan.startedAt) : ""}</ViewField>
            <ViewField label={t("bodyPart")}>{scan.bodyPart}</ViewField>
            <ViewField label={t("contrast")}>{scan.contrast}</ViewField>
            {scan.note ? <ViewField label={t("note")} wide>{scan.note}</ViewField> : null}
          </ViewGrid>
        </ViewSection>
      ) : null}

      {sample ? (
        <ViewSection title={t("sample")}>
          <ViewGrid>
            <ViewField label={t("sampleType")}>{sample.type}</ViewField>
            <ViewField label={t("takenAt")}>{sample.collectedAt ? clock.dateTime(sample.collectedAt) : ""}</ViewField>
            <ViewField label={t("takenBy")}>{sample.by}</ViewField>
            <ViewField label={t("volume")}>{sample.volume}</ViewField>
            <ViewField label={t("tube")}>{sample.container}</ViewField>
            <ViewField label={t("method")}>{sample.method}</ViewField>
            {sample.note ? <ViewField label={t("note")} wide>{sample.note}</ViewField> : null}
          </ViewGrid>
        </ViewSection>
      ) : null}
    </div>
  );
}

/** "View report": a button that opens the released report as a page of paper in a dialog (print or save as a PDF). */
export function ViewReportButton({ orderId, test, size = "sm" }: { orderId: string; test: string; size?: "sm" | "default" }) {
  const t = useTranslations("laboratory.report");
  const [open, setOpen] = useState(false);
  return (
    <>
      <Button type="button" size={size} variant="outline" onClick={() => setOpen(true)}>
        <FileTextIcon aria-hidden="true" />
        {t("view")}
      </Button>
      {open ? <LabReportDialog orderId={orderId} test={test} onClose={() => setOpen(false)} /> : null}
    </>
  );
}

/**
 * The "⋯" menu of a finished order: Quick view opens the side drawer with the report laid out as data and a second tab holding
 * the FHIR resources behind it (the report, the sample, every value, the order and the task) as JSON.
 */
export function ReportQuickViewMenu({ orderId, test }: { orderId: string; test: string }) {
  const t = useTranslations("fhirForm.rowActions");
  const report = useTranslations("laboratory.report");
  const [open, setOpen] = useState(false);
  return (
    <>
      <DropdownMenu>
        <DropdownMenuTrigger render={<Button type="button" variant="ghost" size="icon-sm" aria-label={t("menu", { name: test })} />}>
          <MoreHorizontalIcon />
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="min-w-44">
          <DropdownMenuItem onClick={() => setOpen(true)}>
            <EyeIcon /> {t("quickView")}
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
      {/* The drawer lives outside the menu, which unmounts its items when it closes. */}
      {open ? (
        <QuickViewDrawer<LabReportView>
          open={open}
          onOpenChange={setOpen}
          endpoint={`/api/laboratory/orders/${encodeURIComponent(orderId)}/report`}
          title={report("title", { test })}
          reference={`ServiceRequest/${orderId}`}
          render={(view) => <ReportDetails report={view} />}
        />
      ) : null}
    </>
  );
}
