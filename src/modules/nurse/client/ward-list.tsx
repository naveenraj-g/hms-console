"use client";
// The table object is stable while its rows change: opt out of the React Compiler's caching.
"use no memo";

import { useMemo } from "react";
import { ChevronRightIcon } from "lucide-react";
import { useTranslations } from "next-intl";
import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import { Link } from "@/i18n/navigation";
import { cn } from "@/lib/utils";
import { useDateTime } from "@/modules/shared/client/datetime/use-date-time";
import { DataTable, DataTableColumnHeader, DataTableToolbar, createDataTableColumnHelper, useDataTable } from "@/modules/shared/client/table";
import { humanizeCode } from "@/modules/shared/entities/humanize";
import { nursePaths } from "../entities/paths";
import { ROUND_EVERY_HOURS, type WardStay } from "../entities/stay-chart";

interface Row {
  id: string;
  patient: string;
  about: string;
  place: string;
  since: string;
  doctor: string;
  reason: string;
  /** "" = no round in the last 24 hours, null = could not be read. */
  last: string | null;
}

const helper = createDataTableColumnHelper<Row>();
const getRowId = (row: Row) => row.id;

/** The patients in a bed now, to open one and write the chart. The "Last round" badge turns amber when more than 4 hours old. */
export function WardList({ stays, now }: { stays: WardStay[]; now: number }) {
  const t = useTranslations("nurse.ward");
  const clock = useDateTime();

  const rows = useMemo(
    () =>
      stays.map(
        (stay): Row => ({
          id: stay.id,
          patient: stay.patient.name,
          about: [stay.patient.identifier, stay.patient.gender ? humanizeCode(stay.patient.gender) : "", stay.patient.age ? t("age", { age: stay.patient.age }) : ""].filter(Boolean).join(", "),
          place: stay.place,
          since: stay.since,
          doctor: stay.doctor,
          reason: stay.reason,
          last: stay.lastRoundAt,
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
              <span className="font-medium">{info.getValue()}</span>
              <span className="text-xs text-muted-foreground">{info.row.original.about}</span>
            </span>
          ),
          meta: { label: t("columns.patient"), card: "title" },
        }),
        helper.accessor("place", { header: ({ column }) => <DataTableColumnHeader column={column} title={t("columns.place")} />, cell: (info) => info.getValue() || "-", meta: { label: t("columns.place") } }),
        helper.accessor("last", {
          header: t("columns.last"),
          cell: (info) => {
            const last = info.getValue();
            if (last === null) return <span className="text-muted-foreground">-</span>;
            if (last === "") return <Badge variant="destructive">{t("noRound")}</Badge>;
            const hours = (now - Date.parse(last)) / 3_600_000;
            return <Badge variant={hours > ROUND_EVERY_HOURS ? "outline" : "secondary"}>{t("lastAt", { time: clock.shortDateTime(last) })}</Badge>;
          },
          enableSorting: false,
          meta: { label: t("columns.last") },
        }),
        helper.accessor("since", { header: ({ column }) => <DataTableColumnHeader column={column} title={t("columns.since")} />, cell: (info) => <span className="whitespace-nowrap tabular-nums">{clock.shortDateTime(info.getValue())}</span>, sortFn: "basic", meta: { label: t("columns.since") } }),
        helper.accessor("doctor", { header: t("columns.doctor"), cell: (info) => info.getValue() || "-", enableSorting: false, meta: { label: t("columns.doctor") } }),
        helper.accessor("reason", { header: t("columns.reason"), cell: (info) => <span className="block max-w-64 truncate">{info.getValue() || "-"}</span>, enableSorting: false, meta: { label: t("columns.reason") } }),
        helper.display({
          id: "actions",
          header: () => <span className="sr-only">{t("columns.actions")}</span>,
          cell: (info) => (
            <Link href={nursePaths.stay(info.row.original.id)} aria-label={`${t("open")}: ${info.row.original.patient}`} className={cn(buttonVariants({ size: "sm" }), "whitespace-nowrap")}>
              {t("open")}
              <ChevronRightIcon className="size-4" aria-hidden="true" />
            </Link>
          ),
          enableSorting: false,
          meta: { label: t("columns.actions"), card: "footer" },
        }),
      ]),
    [t, clock, now],
  );

  const table = useDataTable({ columns, data: rows, getRowId });
  return (
    <DataTable
      table={table}
      label={t("title")}
      grid
      emptyState={rows.length === 0 ? <p className="p-8 text-center text-sm text-muted-foreground">{t("empty")}</p> : undefined}
      toolbar={<DataTableToolbar table={table} searchPlaceholder={t("searchPlaceholder")} />}
    />
  );
}
