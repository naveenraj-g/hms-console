"use client";
// The table object is stable while its rows change: opt out of the React Compiler's caching.
"use no memo";

import { useMemo, type ReactNode } from "react";
import { useTranslations } from "next-intl";
import { useDateTime } from "@/modules/shared/client/datetime/use-date-time";
import { DataTable, DataTableColumnHeader, DataTableToolbar, createDataTableColumnHelper, useDataTable } from "@/modules/shared/client/table";
import { LIFESTYLE_NUMBERS, type LifestyleChoiceName, type LifestyleEntry, type LifestyleNumberName } from "@/modules/shared/entities/lifestyle";
import { lifestyleChoiceLabel } from "./choice-label";

type ColumnId = Extract<LifestyleChoiceName, "smoking" | "alcohol" | "diet" | "activity"> | Extract<LifestyleNumberName, "sleepHours">;

const COLUMNS: { id: ColumnId; choice: boolean }[] = [
  { id: "smoking", choice: true },
  { id: "alcohol", choice: true },
  { id: "diet", choice: true },
  { id: "activity", choice: true },
  { id: "sleepHours", choice: false },
];
const unitOf = (name: LifestyleNumberName) => LIFESTYLE_NUMBERS.find((field) => field.name === name)!.unit;

const helper = createDataTableColumnHelper<LifestyleEntry>();
const getRowId = (entry: LifestyleEntry) => entry.id;

/** Every entry, as the rows it is given (newest first), as a table or cards; the rest of each entry is in its quick view. `actions` puts a button at the end of each row. */
export function LifestyleTable({ entries, actions }: { entries: LifestyleEntry[]; actions?: (entry: LifestyleEntry) => ReactNode }) {
  const t = useTranslations("lifestyle");
  const clock = useDateTime();

  const columns = useMemo(
    () =>
      helper.columns([
        helper.accessor("recordedAt", {
          header: ({ column }) => <DataTableColumnHeader column={column} title={t("columns.taken")} />,
          cell: (info) => <span className="whitespace-nowrap tabular-nums">{clock.dateTime(info.getValue())}</span>,
          sortFn: "basic",
          meta: { label: t("columns.taken"), card: "title" },
        }),
        ...COLUMNS.map((column) =>
          helper.accessor((entry) => entry.values[column.id], {
            id: column.id,
            header: () => (
              <span className="whitespace-nowrap">
                {t(`fields.${column.id}`)} {column.choice ? null : <span className="font-normal text-muted-foreground">{unitOf(column.id as LifestyleNumberName)}</span>}
              </span>
            ),
            cell: (info) => {
              const value = info.getValue();
              return <span className="whitespace-nowrap tabular-nums">{value === "" ? <span className="text-muted-foreground">-</span> : column.choice ? lifestyleChoiceLabel(t, value) : value}</span>;
            },
            enableSorting: false,
            meta: { label: t(`fields.${column.id}`) },
          }),
        ),
        ...(actions
          ? [
              helper.display({
                id: "actions",
                header: () => <span className="sr-only">{t("columns.actions")}</span>,
                cell: (info) => actions(info.row.original),
                enableSorting: false,
                meta: { label: t("columns.actions") },
              }),
            ]
          : []),
      ]),
    [t, clock, actions],
  );
  const table = useDataTable({ columns, data: entries, getRowId });

  return <DataTable table={table} label={t("columns.title")} grid layoutKey="lifestyle-layout" toolbar={<DataTableToolbar table={table} search={false} />} />;
}
