import type { Row, RowData } from "@tanstack/react-table";
import type { DataTableFeatures } from "./features";

/**
 * Client-mode filter for a column with `meta.filter.variant = "multiSelect"`: the cell value must
 * be one of the selected values. Use it as `filterFn: multiSelectFilterFn` on the column.
 * (Server tables ignore it: the server does the filtering.)
 */
export function multiSelectFilterFn<TData extends RowData>(
  row: Row<DataTableFeatures, TData>,
  columnId: string,
  filterValue: string[],
): boolean {
  return !filterValue?.length || filterValue.includes(String(row.getValue(columnId)));
}

// An empty selection removes the filter instead of leaving an empty array in the state.
multiSelectFilterFn.autoRemove = (value: unknown) => !Array.isArray(value) || value.length === 0;
