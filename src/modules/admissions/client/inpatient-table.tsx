"use client";
// The table object is stable while its rows and filters change: opt out of the React Compiler's caching.
"use no memo";

import { useMemo } from "react";
import { useTranslations } from "next-intl";
import { Badge } from "@/components/ui/badge";
import { DataTable, DataTableColumnHeader, DataTableToolbar, createDataTableColumnHelper, multiSelectFilterFn, useDataTable } from "@/modules/shared/client/table";
import { ADMISSION_TYPES, placedBeds, type Occupant, type Ward } from "../entities/admission";
import { useAdmissionTime } from "./use-admission-time";

type Inpatient = Occupant & { ward: string; bed: string };

const helper = createDataTableColumnHelper<Inpatient>();
const getRowId = (item: Inpatient) => item.admissionId;

/** Everyone in a bed right now, newest admission first, searchable and filterable. */
export function InpatientTable({ wards, now }: { wards: Ward[]; now: string }) {
  const t = useTranslations("admissions.board");
  const ta = useTranslations("admissions.admit");
  const time = useAdmissionTime();

  const rows = useMemo(
    () =>
      placedBeds(wards)
        .flatMap(({ ward, bed }): Inpatient[] => (bed.occupant ? [{ ...bed.occupant, ward: ward.name, bed: bed.name }] : []))
        .sort((a, b) => Date.parse(b.since) - Date.parse(a.since)),
    [wards],
  );

  const columns = useMemo(
    () =>
      helper.columns([
        helper.accessor("patientName", {
          header: ({ column }) => <DataTableColumnHeader column={column} title={t("columns.patient")} />,
          cell: (info) => <span className="font-medium">{info.getValue()}</span>,
          meta: { label: t("columns.patient") },
        }),
        helper.accessor("bed", { header: t("columns.bed"), enableSorting: false, meta: { label: t("columns.bed") } }),
        helper.accessor("ward", {
          header: t("columns.ward"),
          enableSorting: false,
          filterFn: multiSelectFilterFn,
          meta: { label: t("columns.ward"), filter: { variant: "multiSelect", options: wards.map((ward) => ({ value: ward.name, label: ward.name })) } },
        }),
        helper.accessor("doctor", { header: t("columns.doctor"), enableSorting: false, meta: { label: t("columns.doctor") } }),
        helper.accessor("since", {
          header: ({ column }) => <DataTableColumnHeader column={column} title={t("columns.since")} />,
          cell: (info) => (
            <span className="flex flex-col">
              <span className="whitespace-nowrap">{time.dateTime(info.getValue())}</span>
              <span className="text-xs text-muted-foreground">{time.stay(info.getValue(), now)}</span>
            </span>
          ),
          sortFn: "basic",
          meta: { label: t("columns.since") },
        }),
        helper.accessor("type", {
          header: t("columns.type"),
          cell: (info) => <Badge variant={info.getValue() === "EM" ? "destructive" : "secondary"}>{ta(`type.${info.getValue()}`)}</Badge>,
          enableSorting: false,
          filterFn: multiSelectFilterFn,
          meta: { label: t("columns.type"), filter: { variant: "multiSelect", options: ADMISSION_TYPES.map((value) => ({ value, label: ta(`type.${value}`) })) } },
        }),
        helper.accessor("reason", { header: t("columns.reason"), cell: (info) => info.getValue() || "-", enableSorting: false, meta: { label: t("columns.reason") } }),
      ]),
    [t, ta, time, now, wards],
  );

  const table = useDataTable({ columns, data: rows, getRowId });

  return <DataTable table={table} label={t("inpatients")} grid toolbar={<DataTableToolbar table={table} searchPlaceholder={t("searchPlaceholder")} />} />;
}
