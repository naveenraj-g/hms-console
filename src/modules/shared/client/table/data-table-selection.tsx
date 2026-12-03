"use client";
// React Compiler caches a component when its props are unchanged. The column / row / table objects
// below are stable but their getters return new values, so opt out or the UI shows stale state.
"use no memo";

import type { Row, RowData, Table } from "@tanstack/react-table";
import { useTranslations } from "next-intl";
import { Checkbox } from "@/components/ui/checkbox";
import { createDataTableColumnHelper } from "./column-helper";
import type { DataTableFeatures } from "./features";

function SelectAllCheckbox<TData extends RowData>({ table }: { table: Table<DataTableFeatures, TData> }) {
  const t = useTranslations("table.selection");
  return (
    <Checkbox
      checked={table.getIsAllPageRowsSelected()}
      // "Some" is also true when ALL are selected, so exclude that or the box stays in the mixed state.
      indeterminate={table.getIsSomePageRowsSelected() && !table.getIsAllPageRowsSelected()}
      onCheckedChange={(value) => table.toggleAllPageRowsSelected(!!value)}
      aria-label={t("selectAll")}
    />
  );
}

function SelectRowCheckbox<TData extends RowData>({ row }: { row: Row<DataTableFeatures, TData> }) {
  const t = useTranslations("table.selection");
  return (
    <Checkbox
      checked={row.getIsSelected()}
      disabled={!row.getCanSelect()}
      onCheckedChange={(value) => row.toggleSelected(!!value)}
      aria-label={t("selectRow")}
    />
  );
}

/** Checkbox column. Add it first in `helper.columns([...])` and pass `enableRowSelection` to the hook. */
export function createSelectionColumn<TData extends RowData>() {
  return createDataTableColumnHelper<TData>().display({
    id: "select",
    header: ({ table }) => <SelectAllCheckbox table={table} />,
    cell: ({ row }) => <SelectRowCheckbox row={row} />,
    enableSorting: false,
    enableHiding: false,
    meta: { className: "w-10", headerClassName: "w-10" },
  });
}
