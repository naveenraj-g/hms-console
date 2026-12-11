"use client";

import { PaperclipIcon } from "lucide-react";
import { useFormatter, useTranslations } from "next-intl";
import { Badge } from "@/components/ui/badge";
import { statusTone } from "@/modules/shared/entities/status-tone";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { CLINIC_TIME_ZONE } from "../../entities/clinic-time";
import { AMENDMENT_REASON_URL, reportFileHref, versionsOf, type ReleasedReport } from "../../entities/diagnostics/order";
import { ResultTable } from "./result-table";

/**
 * A released report, as the laboratory and the doctor both read it. Open while `report` is set. `all` lets it show the
 * versions an amendment replaced; `onAmend` (the laboratory only) adds the Amend button.
 */
export function ReportDialog({
  report,
  all = [],
  onClose,
  onAmend,
}: {
  report: ReleasedReport | null;
  all?: ReleasedReport[];
  onClose: () => void;
  onAmend?: (report: ReleasedReport) => void;
}) {
  const t = useTranslations("diagnostics");
  const format = useFormatter();
  const when = (instant: string) =>
    format.dateTime(new Date(instant), {
      dateStyle: "medium",
      timeStyle: "short",
      timeZone: CLINIC_TIME_ZONE,
    });

  return (
    <Dialog open={report !== null} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="max-h-[85vh] overflow-y-auto sm:max-w-2xl">
        {report ? (
          <>
            <DialogHeader>
              <DialogTitle className="flex flex-wrap items-center gap-2">
                {report.report.code.text}
                {report.report.status !== "final" ? <Badge variant={statusTone(report.report.status)}>{t(report.report.status)}</Badge> : null}
              </DialogTitle>
              <DialogDescription>
                {[
                  report.patient.name,
                  t("releasedAt", { when: when(report.report.issued) }),
                  report.report.performer?.[0]
                    ? t("reportedBy", {
                        name: report.report.performer[0].display,
                      })
                    : null,
                ]
                  .filter(Boolean)
                  .join(" · ")}
              </DialogDescription>
            </DialogHeader>
            <Body report={report} />
            {report.report.extension?.find((item) => item.url === AMENDMENT_REASON_URL) ? (
              <p className="rounded-md bg-muted px-3 py-2 text-sm">
                <span className="font-medium">{t("amendReason")}: </span>
                {report.report.extension.find((item) => item.url === AMENDMENT_REASON_URL)?.valueString}
              </p>
            ) : null}
            {versionsOf(all, report)
              .slice(1)
              .map((earlier) => (
                <details key={earlier.report.id} className="rounded-lg border px-3 py-2 text-sm">
                  <summary className="cursor-pointer font-medium">{t("earlierVersion", { when: when(earlier.report.issued) })}</summary>
                  <div className="mt-3 flex flex-col gap-3">
                    <Body report={earlier} />
                  </div>
                </details>
              ))}
            {onAmend ? (
              <Button type="button" variant="outline" className="self-end" onClick={() => onAmend(report)}>
                {t(report.report.status === "preliminary" ? "finalise" : "amend")}
              </Button>
            ) : null}
          </>
        ) : null}
      </DialogContent>
    </Dialog>
  );
}

function Body({ report }: { report: ReleasedReport }) {
  const t = useTranslations("diagnostics");
  return (
    <>
      <section className="flex flex-col gap-1">
        <h3 className="font-semibold">{t(report.discipline === "radiology" ? "impression" : "summary")}</h3>
        <p className="text-sm whitespace-pre-wrap">{report.report.conclusion}</p>
      </section>
      {report.tests.map((test) => (
        <section key={test.orderId} className="flex flex-col gap-1.5 text-sm">
          <h3 className="font-semibold">{test.name}</h3>
          <ResultTable results={test.results} />
        </section>
      ))}
      {report.report.presentedForm?.map((file) => (
        <p key={file.title} className="flex items-center gap-2 text-sm">
          <PaperclipIcon className="size-4 shrink-0" aria-hidden="true" />
          {file.fileId ? (
            <a href={reportFileHref(file.fileId)} target="_blank" rel="noreferrer" className="break-all underline underline-offset-4">
              {file.title}
            </a>
          ) : (
            <span className="break-all">{file.title}</span>
          )}
        </p>
      ))}
    </>
  );
}
