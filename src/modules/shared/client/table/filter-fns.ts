import type { Row, RowData } from "@tanstack/react-table";
import { clinicLocalToInstant } from "@/modules/shared/entities/datetime";
import { splitDateRange } from "@/modules/shared/entities/table/date-range";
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

/**
 * Client-mode filter for a column with `meta.filter.variant = "dateRange"`: the cell holds an instant, the filter is
 * one "from~to" text of clinic-local date-times (see `date-range.ts`). The end is inclusive to the end of its minute.
 */
export function dateRangeFilterFn<TData extends RowData>(
  row: Row<DataTableFeatures, TData>,
  columnId: string,
  filterValue: string[],
): boolean {
  const [from, to] = splitDateRange(filterValue?.[0]);
  const time = new Date(String(row.getValue(columnId))).getTime();
  if (Number.isNaN(time)) return !from && !to;
  if (from && time < new Date(clinicLocalToInstant(from)).getTime()) return false;
  if (to && time > new Date(clinicLocalToInstant(to)).getTime() + 59_999) return false;
  return true;
}

// Both ends empty removes the filter.
dateRangeFilterFn.autoRemove = (value: unknown) => !Array.isArray(value) || (!value[0] && !value[1]);
