"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { toast } from "@/components/ui/toast";
import { useDiagnosticsStore } from "@/modules/shared/client/diagnostics/store";
import type { ReleasedReport } from "@/modules/shared/entities/diagnostics/order";
import { buildAmendment } from "../entities/bench";
import { AmendDialog } from "./amend-dialog";
import type { FileConfig } from "./report-file-field";
import { stamp } from "./use-lab";

/**
 * Correcting a released report, or finalising a preliminary one: `start(report)` opens the dialog, `dialog` is where to
 * render it. Used by the patient screen and the Reports list, so both behave the same.
 */
export function useAmend(fileConfig: FileConfig | null) {
  const t = useTranslations("laboratory.bench");
  const release = useDiagnosticsStore((state) => state.release);
  const operator = useDiagnosticsStore((state) => state.operator);
  const setOperator = useDiagnosticsStore((state) => state.setOperator);
  const [report, setReport] = useState<ReleasedReport | null>(null);

  const dialog = (
    <AmendDialog
      report={report}
      operator={operator}
      fileConfig={fileConfig}
      onClose={() => setReport(null)}
      onAmend={(earlier, change) => {
        const { id, at } = stamp();
        release(buildAmendment(earlier, { ...change, id, at }));
        setOperator(change.reportedBy);
        setReport(null);
        toast.add({ type: "success", title: t(earlier.report.status === "preliminary" ? "finalisedToast" : "amendedToast") });
      }}
    />
  );
  return { start: setReport, dialog };
}
