"use client";
// The table object is stable while its rows and filters change: opt out of the React Compiler's caching.
"use no memo";

import { useMemo } from "react";
import { ChevronRightIcon } from "lucide-react";
import { useTranslations } from "next-intl";
import { parseAsStringLiteral, useQueryState } from "nuqs";
import { Badge } from "@/components/ui/badge";
import { humanizeCode } from "@/modules/shared/entities/humanize";
import { statusTone } from "@/modules/shared/entities/status-tone";
import { Button, buttonVariants } from "@/components/ui/button";
import { Link } from "@/i18n/navigation";
import { cn } from "@/lib/utils";
import { DataTable, DataTableColumnHeader, DataTableToolbar, DataTableUrlFilters, createDataTableColumnHelper, multiSelectFilterFn, useDataTable } from "@/modules/shared/client/table";
import { PERIODS, VISIT_STATUSES, certaintyOf, periodOf, type Period, type Visit, type VisitStatus } from "../entities/chart";
import { practitionerPaths } from "../entities/paths";
import { useChartStore } from "./chart-store";
import { useChartFormat } from "./use-chart-format";

interface Row {
  id: string;
  start: string;
  period: Period;
  patient: string;
  about: string;
  reason: string;
  visitType: string;
  status: VisitStatus;
  diagnosis: string;
  bed: string;
  ward: string;
}

const helper = createDataTableColumnHelper<Row>();
const getRowId = (row: Row) => row.id;

/**
 * The doctor's two lists: "appointments" (today, upcoming or past, chosen in the address) and "inpatients" (the ward
 * round). Booking, rescheduling and cancelling belong to the front desk, so a row only opens its chart.
 */
export function VisitTable({ visits, view, today, period, counts }: { visits: Visit[]; view: "appointments" | "inpatients"; today: string; period: Period; counts: Record<Period, number> }) {
  const t = useTranslations("practitioner.worklist");
  const format = useChartFormat();
  const charts = useChartStore((state) => state.charts);
  // The period is in the address and the SERVER filters by it (and by status and time), so a change renders the page again.
  const [, setPeriod] = useQueryState("when", parseAsStringLiteral(PERIODS).withDefault("today").withOptions({ shallow: false }));

  const rows = useMemo(
    () =>
      // The appointments arrive filtered and in order from the server.
      visits.map((visit): Row => {
          const chart = charts[visit.id] ?? visit.chart;
          return {
            id: visit.id,
            start: visit.start,
            period: periodOf(visit.start, today),
            patient: visit.patient.name,
            about: [visit.patient.identifier, format.patient(visit.patient)].filter(Boolean).join(" · "),
            reason: visit.reason,
            visitType: visit.visitType ?? "",
            status: chart.status,
            diagnosis: chart.conditions.filter((item) => certaintyOf(item) !== "entered-in-error").map((item) => item.code.text).join(", "),
            bed: visit.bed ?? "",
            ward: visit.ward ?? "",
          };
        }),
    [visits, charts, format, today],
  );

  const columns = useMemo(() => {
    const patient = helper.accessor("patient", {
      header: ({ column }) => <DataTableColumnHeader column={column} title={t("columns.patient")} />,
      cell: (info) => (
        <span className="flex flex-col">
          <span className="font-medium">{info.getValue()}</span>
          <span className="text-xs text-muted-foreground">{info.row.original.about}</span>
        </span>
      ),
      meta: { label: t("columns.patient"), card: "title" },
    });
    const time = helper.accessor("start", {
      header: ({ column }) => <DataTableColumnHeader column={column} title={t(view === "inpatients" ? "columns.admitted" : "columns.time")} />,
      cell: (info) => <span className="whitespace-nowrap tabular-nums">{view === "appointments" && info.row.original.period === "today" ? format.time(info.getValue()) : format.dateTime(info.getValue())}</span>,
      sortFn: "basic",
      meta: { label: t(view === "inpatients" ? "columns.admitted" : "columns.time") },
    });
    const text = (id: "reason" | "diagnosis" | "bed") => helper.accessor(id, { header: t(`columns.${id}`), cell: (info) => info.getValue() || "-", enableSorting: false, meta: { label: t(`columns.${id}`) } });
    const ward = helper.accessor("ward", {
      header: t("columns.ward"),
      enableSorting: false,
      filterFn: multiSelectFilterFn,
      meta: { label: t("columns.ward"), card: "field", filter: { variant: "multiSelect", options: [...new Set(visits.map((visit) => visit.ward ?? ""))].map((value) => ({ value, label: value })) } },
    });
    const status = helper.accessor("status", {
      header: t("columns.status"),
      cell: (info) => <Badge variant={statusTone(info.getValue())}>{humanizeCode(info.getValue())}</Badge>,
      enableSorting: false,
      filterFn: multiSelectFilterFn,
      // The appointments' status filter is read by the server (the toolbar below); the inpatient demo list keeps its own.
      meta: { label: t("columns.status"), ...(view === "inpatients" ? { filter: { variant: "multiSelect" as const, options: VISIT_STATUSES.map((value) => ({ value, label: humanizeCode(value) })) } } : {}) },
    });
    const actions = helper.display({
      id: "actions",
      header: () => <span className="sr-only">{t("columns.actions")}</span>,
      cell: (info) => {
        const row = info.row.original;
        const viewOnly = view === "appointments" && (row.status === "finished" || row.period === "upcoming");
        const label = view === "inpatients" ? t("open.chart") : viewOnly ? t("open.view") : row.status === "in-progress" ? t("open.continue") : t("open.start");
        return (
          <div className="flex justify-end">
            <Link
              href={view === "inpatients" ? practitionerPaths.inpatient(row.id) : practitionerPaths.appointment(row.id)}
              aria-label={`${label}: ${row.patient}`}
              className={cn(buttonVariants({ variant: viewOnly ? "ghost" : "outline", size: "sm" }), "whitespace-nowrap")}
            >
              {label}
              <ChevronRightIcon className="size-4" aria-hidden="true" />
            </Link>
          </div>
        );
      },
      enableSorting: false,
      meta: { label: t("columns.actions"), card: "footer" },
    });

    if (view === "inpatients") return helper.columns([patient, text("bed"), ward, time, text("diagnosis"), actions]);
    if (period === "past") return helper.columns([time, patient, text("reason"), text("diagnosis"), status, actions]);
    return helper.columns([time, patient, text("reason"), status, actions]);
  }, [t, format, view, visits, period]);

  const table = useDataTable({ columns, data: rows, getRowId });

  const emptyText = view === "inpatients" ? t("inpatients.empty.progress") : t(`appointments.empty.${period}`);

  return (
    <div className="flex flex-col gap-4">
      {view === "appointments" ? (
        <div role="group" aria-label={t("period.label")} className="flex w-fit max-w-full flex-wrap gap-1 rounded-lg bg-muted p-1">
          {PERIODS.map((value) => (
            <Button key={value} type="button" size="sm" variant={value === period ? "outline" : "ghost"} aria-pressed={value === period} onClick={() => void setPeriod(value)}>
              {t(`period.${value}`)}
              <span className="text-xs text-muted-foreground tabular-nums">{counts[value]}</span>
            </Button>
          ))}
        </div>
      ) : null}
      <DataTable
        table={table}
        label={t(`${view}.title`)}
        grid
        defaultLayout={view === "inpatients" ? "grid" : undefined}
        emptyState={rows.length === 0 ? <p className="p-8 text-center text-sm text-muted-foreground">{emptyText}</p> : undefined}
        toolbar={
          <DataTableToolbar table={table} searchPlaceholder={t("searchPlaceholder")}>
            {view === "appointments" ? (
              <DataTableUrlFilters
                filters={[
                  { kind: "range", param: "start", title: t("columns.time") },
                  { kind: "list", param: "status", title: t("columns.status"), options: VISIT_STATUSES.map((value) => ({ value, label: humanizeCode(value) })) },
                ]}
              />
            ) : null}
          </DataTableToolbar>
        }
      />
    </div>
  );
}
