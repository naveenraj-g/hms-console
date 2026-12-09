"use client";
// The table object is stable while its rows and filters change: opt out of the React Compiler's caching.
"use no memo";

import { useMemo, useState } from "react";
import { ChevronRightIcon } from "lucide-react";
import { useTranslations } from "next-intl";
import { parseAsStringLiteral, useQueryState } from "nuqs";
import { Badge } from "@/components/ui/badge";
import { Button, buttonVariants } from "@/components/ui/button";
import { Link } from "@/i18n/navigation";
import { cn } from "@/lib/utils";
import { ReportDialog } from "@/modules/shared/client/diagnostics/report-dialog";
import { DataTable, DataTableColumnHeader, DataTableToolbar, createDataTableColumnHelper, multiSelectFilterFn, useDataTable } from "@/modules/shared/client/table";
import { flagOf, testName, type Discipline, type ReleasedReport } from "@/modules/shared/entities/diagnostics/order";
import type { LabSeed } from "../entities/bench";
import { laboratoryPaths } from "../entities/paths";
import type { FileConfig } from "./report-file-field";
import { useAmend } from "./use-amend";
import { stageOf, useLabDesk, useLabFormat } from "./use-lab";

const PRIORITIES = ["stat", "urgent", "routine"] as const;
type Priority = (typeof PRIORITIES)[number];
const SHOW = ["todo", "reports"] as const;

interface TodoRow {
  id: string;
  patient: string;
  about: string;
  tests: string;
  priority: Priority;
  ready: number;
  total: number;
  orderedAt: string;
}

interface ReportRow {
  id: string;
  patient: string;
  about: string;
  tests: string;
  abnormal: number;
  status: "preliminary" | "final" | "amended";
  issued: string;
  report: ReleasedReport;
}

const todoHelper = createDataTableColumnHelper<TodoRow>();
const reportHelper = createDataTableColumnHelper<ReportRow>();
const getRowId = (row: { id: string }) => row.id;

const PatientCell = ({ name, about }: { name: string; about: string }) => (
  <span className="flex flex-col">
    <span className="font-medium">{name}</span>
    <span className="text-xs text-muted-foreground">{about}</span>
  </span>
);

/** One row per patient with work waiting, most pressing first: all their tests are handled on one screen. */
function TodoTable({ rows, discipline }: { rows: TodoRow[]; discipline: Discipline }) {
  "use no memo";
  const t = useTranslations("laboratory.worklist");
  const format = useLabFormat();

  const columns = useMemo(
    () =>
      todoHelper.columns([
        todoHelper.accessor("patient", {
          header: ({ column }) => <DataTableColumnHeader column={column} title={t("columns.patient")} />,
          cell: (info) => <PatientCell name={info.getValue()} about={info.row.original.about} />,
          meta: { label: t("columns.patient"), card: "title" },
        }),
        todoHelper.accessor("tests", {
          header: t("columns.tests"),
          enableSorting: false,
          meta: { label: t("columns.tests") },
        }),
        todoHelper.accessor("priority", {
          header: t("columns.priority"),
          cell: (info) => (
            <Badge variant={info.getValue() === "stat" ? "destructive" : info.getValue() === "urgent" ? "default" : "secondary"}>{t(`priority.${info.getValue()}`)}</Badge>
          ),
          enableSorting: false,
          filterFn: multiSelectFilterFn,
          meta: {
            label: t("columns.priority"),
            filter: {
              variant: "multiSelect",
              options: PRIORITIES.map((value) => ({
                value,
                label: t(`priority.${value}`),
              })),
            },
          },
        }),
        todoHelper.accessor("ready", {
          header: t("columns.progress"),
          cell: (info) => (
            <span className="whitespace-nowrap tabular-nums">
              {t("ready", {
                ready: info.getValue(),
                total: info.row.original.total,
              })}
            </span>
          ),
          enableSorting: false,
          meta: { label: t("columns.progress") },
        }),
        todoHelper.accessor("orderedAt", {
          header: ({ column }) => <DataTableColumnHeader column={column} title={t("columns.ordered")} />,
          cell: (info) => <span className="whitespace-nowrap tabular-nums">{format.dateTime(info.getValue())}</span>,
          sortFn: "basic",
          meta: { label: t("columns.ordered") },
        }),
        todoHelper.display({
          id: "actions",
          header: () => <span className="sr-only">{t("columns.actions")}</span>,
          cell: (info) => (
            <div className="flex justify-end">
              <Link
                href={laboratoryPaths.patient(discipline, info.row.original.id)}
                aria-label={`${t("open")}: ${info.row.original.patient}`}
                className={cn(buttonVariants({ variant: "outline", size: "sm" }), "whitespace-nowrap")}
              >
                {t("open")}
                <ChevronRightIcon className="size-4" aria-hidden="true" />
              </Link>
            </div>
          ),
          enableSorting: false,
          meta: { label: t("columns.actions"), card: "footer" },
        }),
      ]),
    [t, format, discipline],
  );

  const table = useDataTable({ columns, data: rows, getRowId });

  return (
    <DataTable
      table={table}
      label={t(`${discipline}.title`)}
      grid
      emptyState={rows.length === 0 ? <p className="p-8 text-center text-sm text-muted-foreground">{t("emptyTodo")}</p> : undefined}
      toolbar={<DataTableToolbar table={table} searchPlaceholder={t("searchPlaceholder")} />}
    />
  );
}

function ReportsTable({ rows, all, discipline, onAmend }: { rows: ReportRow[]; all: ReleasedReport[]; discipline: Discipline; onAmend: (report: ReleasedReport) => void }) {
  "use no memo";
  const t = useTranslations("laboratory.worklist");
  const td = useTranslations("diagnostics");
  const format = useLabFormat();
  const [opened, setOpened] = useState<ReleasedReport | null>(null);

  const columns = useMemo(
    () =>
      reportHelper.columns([
        reportHelper.accessor("patient", {
          header: ({ column }) => <DataTableColumnHeader column={column} title={t("columns.patient")} />,
          cell: (info) => <PatientCell name={info.getValue()} about={info.row.original.about} />,
          meta: { label: t("columns.patient"), card: "title" },
        }),
        reportHelper.accessor("tests", {
          header: t("columns.tests"),
          enableSorting: false,
          meta: { label: t("columns.tests") },
        }),
        reportHelper.accessor("status", {
          header: t("columns.status"),
          cell: (info) => <Badge variant={info.getValue() === "final" ? "secondary" : "outline"}>{td(info.getValue())}</Badge>,
          enableSorting: false,
          meta: { label: t("columns.status") },
        }),
        reportHelper.accessor("abnormal", {
          header: t("columns.flags"),
          cell: (info) => (info.getValue() ? <Badge variant="destructive">{t("abnormal", { count: info.getValue() })}</Badge> : "-"),
          enableSorting: false,
          meta: { label: t("columns.flags") },
        }),
        reportHelper.accessor("issued", {
          header: ({ column }) => <DataTableColumnHeader column={column} title={t("columns.released")} />,
          cell: (info) => <span className="whitespace-nowrap tabular-nums">{format.dateTime(info.getValue())}</span>,
          sortFn: "basic",
          meta: { label: t("columns.released") },
        }),
        reportHelper.display({
          id: "actions",
          header: () => <span className="sr-only">{t("columns.actions")}</span>,
          cell: (info) => (
            <div className="flex justify-end">
              <Button type="button" variant="ghost" size="sm" aria-label={`${t("view")}: ${info.row.original.patient}`} onClick={() => setOpened(info.row.original.report)}>
                {t("view")}
              </Button>
            </div>
          ),
          enableSorting: false,
          meta: { label: t("columns.actions"), card: "footer" },
        }),
      ]),
    [t, td, format],
  );

  const table = useDataTable({ columns, data: rows, getRowId });

  return (
    <>
      <DataTable
        table={table}
        label={t(`${discipline}.title`)}
        grid
        emptyState={rows.length === 0 ? <p className="p-8 text-center text-sm text-muted-foreground">{t("emptyReports")}</p> : undefined}
        toolbar={<DataTableToolbar table={table} searchPlaceholder={t("searchPlaceholder")} />}
      />
      <ReportDialog
        report={opened}
        all={all}
        onClose={() => setOpened(null)}
        onAmend={(report) => {
          setOpened(null);
          onAmend(report);
        }}
      />
    </>
  );
}

export function Worklist({ discipline, seed, fileConfig }: { discipline: Discipline; seed: LabSeed; fileConfig: FileConfig | null }) {
  const t = useTranslations("laboratory.worklist");
  const format = useLabFormat();
  const desk = useLabDesk(discipline, seed);
  const amend = useAmend(fileConfig);
  const [show, setShow] = useQueryState("show", parseAsStringLiteral(SHOW).withDefault("todo"));

  const todo: TodoRow[] = [...new Set(desk.open.map((order) => order.patient.id))]
    .map((patientId) => {
      const orders = desk.open.filter((order) => order.patient.id === patientId);
      return {
        id: patientId,
        patient: orders[0].patient.name,
        about: format.patient(orders[0].patient),
        tests: orders.map(testName).join(", "),
        priority: PRIORITIES.find((priority) => orders.some((order) => order.request.priority === priority)) ?? "routine",
        ready: orders.filter((order) => stageOf(desk.work[order.request.id]) === "resulted").length,
        total: orders.length,
        orderedAt: orders.map((order) => order.request.authoredOn).sort()[0],
      };
    })
    // Most pressing first, and among equals whoever has waited longest.
    .sort((a, b) => PRIORITIES.indexOf(a.priority) - PRIORITIES.indexOf(b.priority) || a.orderedAt.localeCompare(b.orderedAt));

  const reports: ReportRow[] = desk.reports.map((item) => ({
    id: item.report.id,
    patient: item.patient.name,
    about: format.patient(item.patient),
    tests: item.report.code.text ?? "",
    abnormal: item.tests.flatMap((test) => test.results).filter(flagOf).length,
    status: item.report.status,
    issued: item.report.issued,
    report: item,
  }));

  return (
    <div className="flex flex-col gap-4">
      <div role="group" aria-label={t("show.label")} className="flex w-fit max-w-full flex-wrap gap-1 rounded-lg bg-muted p-1">
        {SHOW.map((value) => (
          <Button key={value} type="button" size="sm" variant={value === show ? "outline" : "ghost"} aria-pressed={value === show} onClick={() => void setShow(value)}>
            {t(`show.${value}`)}
            <span className="text-xs text-muted-foreground tabular-nums">{value === "todo" ? todo.length : reports.length}</span>
          </Button>
        ))}
      </div>
      {show === "todo" ? <TodoTable rows={todo} discipline={discipline} /> : <ReportsTable rows={reports} all={desk.all} discipline={discipline} onAmend={amend.start} />}
      {amend.dialog}
    </div>
  );
}
