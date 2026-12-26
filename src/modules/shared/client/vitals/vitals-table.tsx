"use client";
// The table object is stable while its rows change: opt out of the React Compiler's caching.
"use no memo";

import { useMemo, type ReactNode } from "react";
import { useTranslations } from "next-intl";
import { useDateTime } from "@/modules/shared/client/datetime/use-date-time";
import { DataTable, DataTableColumnHeader, DataTableToolbar, createDataTableColumnHelper, useDataTable } from "@/modules/shared/client/table";
import { VITAL_FIELDS, bodyMassIndex, type VitalName, type VitalsReading } from "@/modules/shared/entities/vitals";

type ColumnId = "temperature" | "pulse" | "respiratoryRate" | "spo2" | "weight" | "height" | "bloodPressure" | "bmi";

const unitOf = (name: VitalName) => VITAL_FIELDS.find((field) => field.name === name)!.unit;
/** The columns in reading order: blood pressure (one column for both values) sits after SpO₂. */
const COLUMNS: { id: ColumnId; unit: string }[] = [
  { id: "temperature", unit: unitOf("temperature") },
  { id: "pulse", unit: unitOf("pulse") },
  { id: "respiratoryRate", unit: unitOf("respiratoryRate") },
  { id: "spo2", unit: unitOf("spo2") },
  { id: "bloodPressure", unit: unitOf("systolic") },
  { id: "weight", unit: unitOf("weight") },
  { id: "height", unit: unitOf("height") },
  { id: "bmi", unit: "" },
];

function valueOf(reading: VitalsReading, id: ColumnId): string {
  if (id === "bloodPressure") return reading.values.systolic && reading.values.diastolic ? `${reading.values.systolic}/${reading.values.diastolic}` : "";
  if (id === "bmi") return bodyMassIndex(reading.values.weight, reading.values.height) ?? "";
  return reading.values[id];
}

const helper = createDataTableColumnHelper<VitalsReading>();
const getRowId = (reading: VitalsReading) => reading.id;

/** Every reading, as the rows it is given (newest first), as a table or cards. `actions` puts a button or two at the end of each row. */
export function VitalsTable({ readings, actions }: { readings: VitalsReading[]; actions?: (reading: VitalsReading) => ReactNode }) {
  const t = useTranslations("vitals.columns");
  const clock = useDateTime();

  const columns = useMemo(
    () =>
      helper.columns([
        helper.accessor("recordedAt", {
          header: ({ column }) => <DataTableColumnHeader column={column} title={t("taken")} />,
          cell: (info) => <span className="whitespace-nowrap tabular-nums">{clock.dateTime(info.getValue())}</span>,
          sortFn: "basic",
          meta: { label: t("taken"), card: "title" },
        }),
        ...COLUMNS.map((column) =>
          helper.accessor((reading) => valueOf(reading, column.id), {
            id: column.id,
            header: () => (
              <span className="whitespace-nowrap">
                {t(column.id)} {column.unit ? <span className="font-normal text-muted-foreground">{column.unit}</span> : null}
              </span>
            ),
            cell: (info) => <span className="whitespace-nowrap tabular-nums">{info.getValue() === "" ? <span className="text-muted-foreground">-</span> : info.getValue()}</span>,
            enableSorting: false,
            meta: { label: column.unit ? `${t(column.id)} (${column.unit})` : t(column.id) },
          }),
        ),
        ...(actions
          ? [
              helper.display({
                id: "actions",
                header: () => <span className="sr-only">{t("actions")}</span>,
                cell: (info) => actions(info.row.original),
                enableSorting: false,
                meta: { label: t("actions") },
              }),
            ]
          : []),
      ]),
    [t, clock, actions],
  );
  const table = useDataTable({ columns, data: readings, getRowId });

  return <DataTable table={table} label={t("title")} grid layoutKey="vitals-layout" toolbar={<DataTableToolbar table={table} search={false} />} />;
}
