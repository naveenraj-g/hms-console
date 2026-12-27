"use client";
// The table object is stable while its rows change: opt out of the React Compiler's caching.
"use no memo";

import { useMemo, useState } from "react";
import { ChevronRightIcon } from "lucide-react";
import { useTranslations } from "next-intl";
import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Link } from "@/i18n/navigation";
import { cn } from "@/lib/utils";
import { useDateTime } from "@/modules/shared/client/datetime/use-date-time";
import { DataTable, DataTableColumnHeader, DataTableToolbar, DataTableUrlFilters, createDataTableColumnHelper, useDataTable } from "@/modules/shared/client/table";
import { humanizeCode } from "@/modules/shared/entities/humanize";
import { statusTone } from "@/modules/shared/entities/status-tone";
import { nursePaths } from "../entities/paths";
import { NURSE_VISIT_STATUSES, type NurseVisit } from "../entities/visit";

interface Row {
  id: string;
  start: string;
  patient: string;
  about: string;
  doctor: string;
  reason: string;
  status: string;
}

const helper = createDataTableColumnHelper<Row>();
const getRowId = (row: Row) => row.id;

function VisitRows({ visits, done }: { visits: NurseVisit[]; done: boolean }) {
  const t = useTranslations("nurse.outpatient");
  const clock = useDateTime();

  const rows = useMemo(
    () =>
      visits.map(
        (visit): Row => ({
          id: visit.id,
          start: visit.start,
          patient: visit.patient.name,
          about: [visit.patient.identifier, visit.patient.gender ? humanizeCode(visit.patient.gender) : "", visit.patient.age === undefined ? "" : t("age", { age: visit.patient.age })].filter(Boolean).join(", "),
          doctor: visit.doctor,
          reason: visit.reason,
          status: visit.status,
        }),
      ),
    [visits, t],
  );

  const columns = useMemo(
    () =>
      helper.columns([
        helper.accessor("start", {
          header: ({ column }) => <DataTableColumnHeader column={column} title={t("columns.time")} />,
          cell: (info) => <span className="whitespace-nowrap tabular-nums">{clock.time(info.getValue())}</span>,
          sortFn: "basic",
          meta: { label: t("columns.time") },
        }),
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
        helper.accessor("doctor", { header: t("columns.doctor"), cell: (info) => info.getValue() || "-", enableSorting: false, meta: { label: t("columns.doctor") } }),
        helper.accessor("reason", { header: t("columns.reason"), cell: (info) => <span className="block max-w-64 truncate">{info.getValue() || "-"}</span>, enableSorting: false, meta: { label: t("columns.reason") } }),
        helper.accessor("status", {
          header: t("columns.status"),
          cell: (info) => <Badge variant={statusTone(info.getValue())}>{humanizeCode(info.getValue())}</Badge>,
          enableSorting: false,
          meta: { label: t("columns.status") },
        }),
        helper.display({
          id: "actions",
          header: () => <span className="sr-only">{t("columns.actions")}</span>,
          cell: (info) => (
            <Link
              href={nursePaths.visit(info.row.original.id)}
              aria-label={`${t(done ? "view" : "record")}: ${info.row.original.patient}`}
              className={cn(buttonVariants({ variant: done ? "outline" : "default", size: "sm" }), "whitespace-nowrap")}
            >
              {t(done ? "view" : "record")}
              <ChevronRightIcon className="size-4" aria-hidden="true" />
            </Link>
          ),
          enableSorting: false,
          meta: { label: t("columns.actions"), card: "footer" },
        }),
      ]),
    [t, clock, done],
  );

  const table = useDataTable({ columns, data: rows, getRowId });

  return (
    <DataTable
      table={table}
      label={t("title")}
      grid
      emptyState={rows.length === 0 ? <p className="p-8 text-center text-sm text-muted-foreground">{t(done ? "empty.seen" : "empty.waiting")}</p> : undefined}
      toolbar={
        <DataTableToolbar table={table} searchPlaceholder={t("searchPlaceholder")}>
          {/* The filters are in the address: the server reads and sends only the matching appointments. */}
          <DataTableUrlFilters
            filters={[
              { kind: "range", param: "time", title: t("columns.time") },
              { kind: "list", param: "status", title: t("columns.status"), options: NURSE_VISIT_STATUSES.map((value) => ({ value, label: humanizeCode(value) })) },
            ]}
          />
        </DataTableToolbar>
      }
    />
  );
}

/** Today's appointments of the clinic: those still to be seen first, the ones the doctor has finished on the second tab. */
export function OutpatientList({ visits }: { visits: NurseVisit[] }) {
  const t = useTranslations("nurse.outpatient");
  const [tab, setTab] = useState("waiting");
  const waiting = visits.filter((visit) => visit.status !== "fulfilled");
  const seen = visits.filter((visit) => visit.status === "fulfilled");

  return (
    <Tabs value={tab} onValueChange={setTab}>
      <TabsList>
        <TabsTrigger value="waiting">{t("tabs.waiting", { count: waiting.length })}</TabsTrigger>
        <TabsTrigger value="seen">{t("tabs.seen", { count: seen.length })}</TabsTrigger>
      </TabsList>
      <TabsContent value="waiting">
        <VisitRows visits={waiting} done={false} />
      </TabsContent>
      <TabsContent value="seen">
        <VisitRows visits={seen} done />
      </TabsContent>
    </Tabs>
  );
}
