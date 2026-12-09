"use client";

import { useMemo } from "react";
import { useFormatter, useTranslations } from "next-intl";
import { useDiagnosticsStore } from "@/modules/shared/client/diagnostics/store";
import { CLINIC_TIME_ZONE } from "@/modules/shared/entities/clinic-time";
import { currentReports, disciplineOf, type DiagnosticPatient, type Discipline, type LabOrder, type Work } from "@/modules/shared/entities/diagnostics/order";
import type { LabSeed } from "../entities/bench";

/** ordered: not yet accepted by the lab; accepted: sample not yet taken or scan not yet done; performed: sample taken or scan done. */
export type Stage = "ordered" | "accepted" | "performed" | "resulted";
export const stageOf = (work: Work | undefined): Stage =>
  work?.results ? "resulted" : work?.specimen || work?.study ? "performed" : work?.task && work.task.status !== "rejected" ? "accepted" : "ordered";

/** The id, time and label number of something done now, read from the clock when it is done. */
export const stamp = () => {
  const now = Date.now();
  return { id: `demo-lab-${now}`, at: new Date(now).toISOString(), number: String(now).slice(-5) };
};

/** One desk's picture: the sample data with everything done in this tab laid over it. */
export function useLabDesk(discipline: Discipline, seed: LabSeed) {
  const placed = useDiagnosticsStore((state) => state.placed);
  const cancelled = useDiagnosticsStore((state) => state.cancelled);
  const changed = useDiagnosticsStore((state) => state.work);
  const released = useDiagnosticsStore((state) => state.released);

  return useMemo(() => {
    const every = [...seed.released, ...released].filter((item) => item.discipline === discipline);
    const reports = currentReports(every).sort((a, b) => b.report.issued.localeCompare(a.report.issued));
    const reported = new Set(every.flatMap((item) => item.tests.map((test) => test.orderId)));
    const work = { ...seed.work, ...changed };
    // An order the laboratory declined is closed: the doctor is told why and orders again if needed.
    const open: LabOrder[] = [...seed.orders, ...Object.values(placed)].filter(
      (order) =>
        disciplineOf(order.request.category[0]?.text ?? "") === discipline &&
        !cancelled[order.request.id] &&
        !reported.has(order.request.id) &&
        work[order.request.id]?.task?.status !== "rejected",
    );
    return { open, reports, all: every, work };
  }, [seed, discipline, placed, cancelled, changed, released]);
}

export function useLabFormat() {
  const format = useFormatter();
  const t = useTranslations("laboratory.worklist");
  return {
    dateTime: (instant: string) =>
      format.dateTime(new Date(instant), {
        day: "numeric",
        month: "short",
        hour: "numeric",
        minute: "2-digit",
        timeZone: CLINIC_TIME_ZONE,
      }),
    patient: (patient: DiagnosticPatient) => t("ageSex", { age: patient.age, gender: t(`gender.${patient.gender}`) }),
  };
}
