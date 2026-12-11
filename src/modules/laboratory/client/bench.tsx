"use client";

import { useState } from "react";
import { ArrowLeftIcon } from "lucide-react";
import { useTranslations } from "next-intl";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { statusTone } from "@/modules/shared/entities/status-tone";
import { Button, buttonVariants } from "@/components/ui/button";
import { toast } from "@/components/ui/toast";
import { Link } from "@/i18n/navigation";
import { cn } from "@/lib/utils";
import { ReportDialog } from "@/modules/shared/client/diagnostics/report-dialog";
import { useDiagnosticsStore } from "@/modules/shared/client/diagnostics/store";
import { testName, type Discipline, type LabOrder, type ReleasedReport, type Work } from "@/modules/shared/entities/diagnostics/order";
import {
  buildReading,
  buildReport,
  buildResults,
  buildSpecimen,
  buildStudy,
  buildTask,
  REJECTION_REASONS,
  withTaskStatus,
  type LabSeed,
  type RejectionReason,
  type SampleInput,
  type ScanInput,
} from "../entities/bench";
import { laboratoryPaths } from "../entities/paths";
import { testDefinition } from "../entities/tests";
import type { FileConfig, ReportFile } from "./report-file-field";
import { ReportPanel } from "./report-panel";
import { TestCard } from "./test-card";
import { useAmend } from "./use-amend";
import { stageOf, stamp, useLabDesk, useLabFormat } from "./use-lab";

/**
 * One patient at one desk: a card per test that holds every step (sample or scan, results), and beside them the report that
 * gathers the finished ones.
 */
export function Bench({ discipline, patientId, seed, fileConfig }: { discipline: Discipline; patientId: string; seed: LabSeed; fileConfig: FileConfig | null }) {
  const t = useTranslations("laboratory.bench");
  const td = useTranslations("diagnostics");
  const format = useLabFormat();
  const desk = useLabDesk(discipline, seed);
  const record = useDiagnosticsStore((state) => state.record);
  const release = useDiagnosticsStore((state) => state.release);
  const operator = useDiagnosticsStore((state) => state.operator);
  const setOperator = useDiagnosticsStore((state) => state.setOperator);
  const [opened, setOpened] = useState<ReleasedReport | null>(null);
  const amend = useAmend(fileConfig);

  const orders = desk.open.filter((order) => order.patient.id === patientId);
  const reports = desk.reports.filter((item) => item.patient.id === patientId);
  const patient = orders[0]?.patient ?? reports[0]?.patient;
  const work = (order: LabOrder): Work | undefined => desk.work[order.request.id];
  const change = (order: LabOrder, next: Work) => record({ [order.request.id]: { ...work(order), ...next } });

  const back = (
    <Link href={laboratoryPaths.list(discipline)} aria-label={t("back")} className={cn(buttonVariants({ variant: "ghost", size: "icon" }))}>
      <ArrowLeftIcon aria-hidden="true" />
    </Link>
  );

  if (!patient) {
    return (
      <div className="flex flex-col items-start gap-3">
        {back}
        <p className="text-sm text-muted-foreground">{t("nothing")}</p>
      </div>
    );
  }

  const waiting = discipline === "pathology" ? orders.filter((order) => stageOf(work(order)) === "accepted") : [];
  const ready = orders.filter((order) => stageOf(work(order)) === "resulted");

  /** The laboratory takes the order on (a FHIR Task); the sample comes next. */
  const accept = (order: LabOrder, owner: string) => {
    const { id, at } = stamp();
    change(order, { task: buildTask({ id, at, owner, status: "accepted" }, order) });
    setOperator(owner);
  };

  /** Declining closes the order on this desk, and the doctor sees why. */
  const decline = (order: LabOrder, owner: string, reason: string) => {
    const { id, at } = stamp();
    change(order, { task: buildTask({ id, at, owner, status: "rejected", reason }, order) });
    setOperator(owner);
    toast.add({ type: "success", title: t("accept.declined") });
  };

  /** One sample serves every waiting test that needs that kind. */
  const collect = (input: SampleInput, orderIds: string[]) => {
    const served = waiting.filter((order) => orderIds.includes(order.request.id));
    const specimen = buildSpecimen(input, served);
    const { at } = stamp();
    record(Object.fromEntries(served.map((order) => [order.request.id, { ...work(order), specimen, task: withTaskStatus(work(order)?.task, "in-progress", at) }])));
    setOperator(input.collector);
    toast.add({
      type: "success",
      title: t("collected", { number: specimen.accessionIdentifier.value }),
    });
  };

  const scan = (order: LabOrder, input: ScanInput) => {
    const { at } = stamp();
    change(order, { study: buildStudy(input, order), task: withTaskStatus(work(order)?.task, "in-progress", at) });
    setOperator(input.technologist);
    toast.add({
      type: "success",
      title: t("scan.saved", { number: input.accession }),
    });
  };

  /** The rejected sample stays on record with its reason, and every test that shared it waits for a new one. */
  const reject = (sampleId: string, reason: RejectionReason) => {
    const served = orders.filter((order) => work(order)?.specimen?.id === sampleId);
    const { at } = stamp();
    record(
      Object.fromEntries(
        served.map((order) => {
          const current = work(order)!;
          const refused = { ...current.specimen!, status: "unsatisfactory" as const, condition: [{ text: REJECTION_REASONS[reason] }] };
          return [order.request.id, { task: withTaskStatus(current.task, "accepted", at), rejected: [...(current.rejected ?? []), refused] }];
        }),
      ),
    );
  };

  /** A sample can be rejected only while no result has been taken from it. */
  const canReject = (sampleId: string) => orders.every((order) => work(order)?.specimen?.id !== sampleId || !work(order)?.results);

  const releaseReport = (chosen: LabOrder[], conclusion: string, reportedBy: string, file: ReportFile | null, preliminary: boolean) => {
    const { id, at } = stamp();
    const report = buildReport({
      id,
      at,
      discipline,
      tests: chosen.map((order) => ({
        order,
        results: work(order)?.results ?? [],
        specimen: work(order)?.specimen,
        study: work(order)?.study,
      })),
      conclusion,
      reportedBy,
      preliminary,
      file: file ?? undefined,
    });
    setOperator(reportedBy);
    release(report);
    // The laboratory's work on these orders is finished once the report is final; a preliminary one is not final yet.
    if (!preliminary) record(Object.fromEntries(chosen.map((order) => [order.request.id, { ...work(order), task: withTaskStatus(work(order)?.task, "completed", at) }])));
    toast.add({
      type: "success",
      title: t("released"),
      description: report.report.code.text,
    });
  };

  return (
    <div className="@container/bench flex flex-col gap-4">
      <header className="flex flex-wrap items-center gap-3 rounded-xl border bg-card px-3 py-2">
        {back}
        <Avatar className="size-9">
          <AvatarFallback className="bg-primary/10 font-semibold text-primary">{patient.name.slice(0, 2).toUpperCase()}</AvatarFallback>
        </Avatar>
        <h1 className="text-lg font-semibold">{patient.name}</h1>
        <p className="text-sm text-muted-foreground">
          {format.patient(patient)}
          {orders[0] ? ` · ${t(`source.${orders[0].source}`)}` : ""}
        </p>
      </header>

      <div className="grid items-start gap-4 @min-[52rem]/bench:grid-cols-[minmax(0,1fr)_20rem]">
        <div className="flex min-w-0 flex-col gap-4">
          {orders.map((order) => {
            const sample = work(order)?.specimen;
            return (
              <TestCard
                key={order.request.id}
                order={order}
                work={work(order)}
                operator={operator}
                sameKind={waiting.filter((other) => other.request.id !== order.request.id && testDefinition(testName(other)).specimen === testDefinition(testName(order)).specimen)}
                onCollect={collect}
                onAccept={(owner) => accept(order, owner)}
                onDecline={(owner, reason) => decline(order, owner, reason)}
                onScan={(input) => scan(order, input)}
                onValues={(values, remark, analyser) => {
                  const { id, at } = stamp();
                  change(order, {
                    results: buildResults(id, at, order, sample, values, { remark, analyser }),
                  });
                }}
                onFindings={(technique, findings) => {
                  const { id, at } = stamp();
                  change(order, {
                    results: buildReading(id, at, order, technique, findings),
                  });
                }}
                priors={reports.filter((item) => !item.tests.some((test) => test.orderId === order.request.id))}
                onOpenPrior={setOpened}
                onReject={sample && canReject(sample.id) ? (reason) => reject(sample.id, reason) : undefined}
              />
            );
          })}

          {reports.length > 0 ? (
            <section aria-label={t("releasedReports")} className="flex flex-col gap-2 rounded-xl border bg-card p-4">
              <h2 className="font-semibold">{t("releasedReports")}</h2>
              <ul className="divide-y">
                {reports.map((item) => (
                  <li key={item.report.id} className="flex items-center gap-3 py-2">
                    <span className="flex min-w-0 flex-1 flex-col">
                      <span className="flex flex-wrap items-center gap-2 font-medium">
                        {item.report.code.text}
                        {item.report.status !== "final" ? <Badge variant={statusTone(item.report.status)}>{td(item.report.status)}</Badge> : null}
                      </span>
                      <span className="text-xs text-muted-foreground">{format.dateTime(item.report.issued)}</span>
                    </span>
                    <Button type="button" variant="ghost" size="sm" onClick={() => setOpened(item)}>
                      {t("viewReport")}
                    </Button>
                  </li>
                ))}
              </ul>
            </section>
          ) : null}
        </div>

        {orders.length > 0 ? (
          <ReportPanel discipline={discipline} ready={ready} pending={orders.length - ready.length} operator={operator} fileConfig={fileConfig} onRelease={releaseReport} />
        ) : null}
      </div>
      <ReportDialog
        report={opened}
        all={desk.all}
        onClose={() => setOpened(null)}
        onAmend={(report) => {
          setOpened(null);
          amend.start(report);
        }}
      />
      {amend.dialog}
    </div>
  );
}
