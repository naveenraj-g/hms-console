"use client";
// The table object is stable while its rows change: opt out of the React Compiler's caching.
"use no memo";

import { useMemo } from "react";
import { ChevronRightIcon } from "lucide-react";
import { useTranslations } from "next-intl";
import { parseAsStringLiteral, useQueryState } from "nuqs";
import { Badge } from "@/components/ui/badge";
import { Button, buttonVariants } from "@/components/ui/button";
import { Link } from "@/i18n/navigation";
import { cn } from "@/lib/utils";
import { useDateTime } from "@/modules/shared/client/datetime/use-date-time";
import { DataTable, DataTableColumnHeader, DataTableToolbar, DataTableUrlFilters, createDataTableColumnHelper, useDataTable } from "@/modules/shared/client/table";
import type { Admission } from "@/modules/shared/entities/admission";
import { humanizeCode } from "@/modules/shared/entities/humanize";
import { statusTone } from "@/modules/shared/entities/status-tone";
import { STAY_PERIODS, STAY_PAST_STATUSES, type StayPeriod } from "../entities/stays";
import { practitionerPaths } from "../entities/paths";

interface Row {
  id: string;
  /** Name and ID together, so one search box finds a patient by either. */
  patient: string;
  name: string;
  about: string;
  status: string;
  place: string;
  start: string;
  requestedAt: string;
  reason: string;
}

const helper = createDataTableColumnHelper<Row>();
const getRowId = (row: Row) => row.id;

/**
 * The doctor's inpatient stays: "In progress" (who is in the hospital now) and "Past" (every other stay: planned, finished,
 * cancelled, with a status filter). The tab and the status filter are in the address and the SERVER applies them; search by
 * the patient's name or ID runs on the rows it sent. A row opens the stay's chart.
 */
export function StayTable({ stays, period, counts }: { stays: Admission[]; period: StayPeriod; counts: Record<StayPeriod, number> }) {
  const t = useTranslations("practitioner.worklist");
  const clock = useDateTime();
  const [, setPeriod] = useQueryState("when", parseAsStringLiteral(STAY_PERIODS).withDefault("progress").withOptions({ shallow: false }));

  const rows = useMemo(
    () =>
      stays.map(
        (stay): Row => ({
          id: stay.id,
          patient: `${stay.patient.name} ${stay.patient.identifier}`,
          name: stay.patient.name,
          about: [stay.patient.identifier, stay.patient.age ? t("age", { age: stay.patient.age }) : "", stay.patient.gender ? humanizeCode(stay.patient.gender) : ""].filter(Boolean).join(" · "),
          status: stay.status,
          place: stay.place?.name ?? "",
          start: stay.start,
          requestedAt: stay.requestedAt,
          reason: stay.reason,
        }),
      ),
    [stays, t],
  );

  const columns = useMemo(
    () =>
      helper.columns([
        helper.accessor("patient", {
          header: ({ column }) => <DataTableColumnHeader column={column} title={t("columns.patient")} />,
          cell: (info) => (
            <span className="flex flex-col">
              <span className="font-medium">{info.row.original.name}</span>
              <span className="text-xs text-muted-foreground">{info.row.original.about}</span>
            </span>
          ),
          meta: { label: t("columns.patient"), card: "title" as const },
        }),
        helper.accessor("status", {
          header: t("columns.status"),
          cell: (info) => <Badge variant={statusTone(info.getValue())}>{humanizeCode(info.getValue())}</Badge>,
          enableSorting: false,
          meta: { label: t("columns.status"), card: "badge" as const },
        }),
        helper.accessor("place", { header: t("columns.place"), cell: (info) => info.getValue() || "-", enableSorting: false, meta: { label: t("columns.place") } }),
        helper.accessor("start", {
          header: ({ column }) => <DataTableColumnHeader column={column} title={t("columns.admitted")} />,
          cell: (info) => (info.getValue() ? <span className="whitespace-nowrap tabular-nums">{clock.dateTime(info.getValue())}</span> : "-"),
          sortFn: "basic",
          meta: { label: t("columns.admitted") },
        }),
        helper.accessor("requestedAt", {
          header: t("columns.requested"),
          cell: (info) => (info.getValue() ? <span className="whitespace-nowrap tabular-nums">{clock.dateTime(info.getValue())}</span> : "-"),
          enableSorting: false,
          meta: { label: t("columns.requested") },
        }),
        helper.accessor("reason", { header: t("columns.reason"), cell: (info) => <span className="block max-w-64 truncate">{info.getValue() || "-"}</span>, enableSorting: false, meta: { label: t("columns.reason") } }),
        helper.display({
          id: "actions",
          header: () => <span className="sr-only">{t("columns.actions")}</span>,
          cell: (info) => {
            const row = info.row.original;
            const label = row.status === "in-progress" ? t("open.chart") : t("open.view");
            return (
              <div className="flex justify-end">
                <Link href={practitionerPaths.inpatient(row.id)} aria-label={`${label}: ${row.name}`} className={cn(buttonVariants({ variant: row.status === "in-progress" ? "outline" : "ghost", size: "sm" }), "whitespace-nowrap")}>
                  {label}
                  <ChevronRightIcon className="size-4" aria-hidden="true" />
                </Link>
              </div>
            );
          },
          enableSorting: false,
          meta: { label: t("columns.actions"), card: "footer" as const },
        }),
      ]),
    [t, clock],
  );

  const table = useDataTable({ columns, data: rows, getRowId });

  return (
    <div className="flex flex-col gap-4">
      <div role="group" aria-label={t("inpatients.periods.label")} className="flex w-fit max-w-full flex-wrap gap-1 rounded-lg bg-muted p-1">
        {STAY_PERIODS.map((value) => (
          <Button key={value} type="button" size="sm" variant={value === period ? "outline" : "ghost"} aria-pressed={value === period} onClick={() => void setPeriod(value)}>
            {t(`inpatients.periods.${value}`)}
            <span className="text-xs text-muted-foreground tabular-nums">{counts[value]}</span>
          </Button>
        ))}
      </div>
      <DataTable
        table={table}
        label={t("inpatients.title")}
        grid
        emptyState={rows.length === 0 ? <p className="p-8 text-center text-sm text-muted-foreground">{t(`inpatients.empty.${period}`)}</p> : undefined}
        toolbar={
          <DataTableToolbar table={table} searchPlaceholder={t("inpatients.search")}>
            {/* The status filter is read by the server; in progress is always "in progress", so only the past list has it. */}
            {period === "past" ? <DataTableUrlFilters filters={[{ kind: "list", param: "status", title: t("columns.status"), options: STAY_PAST_STATUSES.map((value) => ({ value, label: humanizeCode(value) })) }]} /> : null}
          </DataTableToolbar>
        }
      />
    </div>
  );
}
