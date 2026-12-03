"use client";

import { useTable } from "@tanstack/react-table";
import type {
  ColumnDef,
  RowData,
  SortingState,
  ColumnVisibilityState,
} from "@tanstack/react-table";
import { dataTableFeatures, type DataTableFeatures } from "./features";

interface UseDataTableOptions<TData extends RowData> {
  /** Keep this reference stable (module scope or useMemo). A new array every render rebuilds the table. */
  columns: ColumnDef<DataTableFeatures, TData>[];
  /** The COMPLETE dataset. Filtering, sorting and paging all run in the browser. Keep it stable. */
  data: TData[];
  /** Required for row selection to survive sorting and filtering. */
  getRowId?: (row: TData, index: number) => string;
  initialPageSize?: number;
  initialSorting?: SortingState;
  initialColumnVisibility?: ColumnVisibilityState;
  enableRowSelection?: boolean;
}

/**
 * Client-side table: all data is in memory and TanStack Table does the filtering, sorting and
 * paging. State is local (not in the URL). For large or remote data use `useServerDataTable`.
 */
export function useDataTable<TData extends RowData>({
  columns,
  data,
  getRowId,
  initialPageSize = 10,
  initialSorting = [],
  initialColumnVisibility = {},
  enableRowSelection = false,
}: UseDataTableOptions<TData>) {
  return useTable({
    features: dataTableFeatures,
    columns,
    data,
    getRowId,
    enableRowSelection,
    globalFilterFn: "includesString",
    initialState: {
      pagination: { pageIndex: 0, pageSize: initialPageSize },
      sorting: initialSorting,
      columnVisibility: initialColumnVisibility,
    },
  });
}
