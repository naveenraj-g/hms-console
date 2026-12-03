"use client";

import { useCallback, useMemo, useOptimistic, useTransition } from "react";
import { functionalUpdate, useTable } from "@tanstack/react-table";
import type {
  ColumnDef,
  ColumnFiltersState,
  PaginationState,
  RowData,
  ColumnVisibilityState,
} from "@tanstack/react-table";
import { usePathname, useRouter } from "@/i18n/navigation";
import {
  clearedQuery,
  ownedParamNames,
  serializeTableQuery,
  type TableQuery,
  type TableQueryConfig,
} from "@/modules/shared/entities/table/search-params";
import { dataTableFeatures, type DataTableFeatures } from "./features";

interface UseServerDataTableOptions<TData extends RowData> {
  /** Keep this reference stable (module scope or useMemo). */
  columns: ColumnDef<DataTableFeatures, TData>[];
  /** The current page of rows, already filtered, sorted and sliced by the server. */
  data: TData[];
  /** Total rows matching the query (all pages). Drives the page count. */
  rowCount: number;
  /** Parsed from the URL on the server (`parseTableQuery`) and passed down as a prop. */
  query: TableQuery;
  /** The same config the server used to parse and validate the URL. */
  config: TableQueryConfig;
  getRowId?: (row: TData, index: number) => string;
  initialColumnVisibility?: ColumnVisibilityState;
  enableRowSelection?: boolean;
}

/**
 * Server-side table whose single source of truth is the URL.
 *
 * Flow: the Server Component parses `searchParams`, fetches one page and renders this table with
 * the rows, `rowCount` and parsed `query`. When the user sorts, searches, filters or pages, this
 * hook writes the new query to the URL (`router.replace`), Next re-renders the Server Component
 * with fresh rows, and the table shows them. Because state lives in the URL the view is
 * shareable, survives a refresh and works with the back button.
 *
 * - Any change except paging resets to page 1 (no way to forget it).
 * - `useOptimistic` shows the new sort/search/page immediately while the server responds;
 *   `isPending` is true meanwhile so the table can dim and set `aria-busy`.
 * - Other query params on the page are left untouched.
 */
export function useServerDataTable<TData extends RowData>({
  columns,
  data,
  rowCount,
  query,
  config,
  getRowId,
  initialColumnVisibility = {},
  enableRowSelection = false,
}: UseServerDataTableOptions<TData>) {
  const router = useRouter();
  const pathname = usePathname();
  const [isPending, startTransition] = useTransition();
  const [current, setOptimisticQuery] = useOptimistic(query);

  const navigate = useCallback(
    (next: TableQuery) => {
      // Keep params that belong to the rest of the page; replace only the ones this table owns.
      const params = new URLSearchParams(window.location.search);
      for (const name of ownedParamNames(config)) params.delete(name);
      for (const [name, value] of serializeTableQuery(next, config)) params.set(name, value);

      const urlQuery: Record<string, string | string[]> = {};
      for (const name of new Set(params.keys())) {
        const values = params.getAll(name);
        urlQuery[name] = values.length > 1 ? values : values[0];
      }

      startTransition(() => {
        setOptimisticQuery(next);
        router.replace({ pathname, query: urlQuery }, { scroll: false });
      });
    },
    [config, pathname, router, setOptimisticQuery],
  );

  /** Clears the search and every filter in ONE navigation. Sort and page size are kept. */
  const reset = useCallback(() => navigate(clearedQuery(current)), [current, navigate]);

  const state = useMemo(
    () => ({
      sorting: current.sort,
      columnFilters: Object.entries(current.filters).map(([id, value]) => ({ id, value })),
      globalFilter: current.q,
      pagination: { pageIndex: current.page - 1, pageSize: current.pageSize },
    }),
    [current],
  );

  const table = useTable({
    features: dataTableFeatures,
    columns,
    data,
    getRowId,
    enableRowSelection,
    rowCount,
    // The server owns these stages; TanStack only renders what it is given.
    manualSorting: true,
    manualFiltering: true,
    manualPagination: true,
    autoResetPageIndex: false,
    state,
    initialState: { columnVisibility: initialColumnVisibility },

    onSortingChange: (updater) => {
      const sort = functionalUpdate(updater, state.sorting).filter((rule) => config.sortableColumns.includes(rule.id));
      navigate({ ...current, sort, page: 1 });
    },
    onGlobalFilterChange: (updater) => {
      const q = String(functionalUpdate(updater, state.globalFilter) ?? "").trim();
      if (q === current.q) return;
      table.resetRowSelection(true); // the selected rows may no longer match the results
      navigate({ ...current, q, page: 1 });
    },
    onColumnFiltersChange: (updater) => {
      const next: ColumnFiltersState = functionalUpdate(updater, state.columnFilters);
      table.resetRowSelection(true);
      const filters: Record<string, string[]> = {};
      for (const { id, value } of next) {
        if (config.filterableColumns.includes(id) && Array.isArray(value) && value.length) {
          filters[id] = value.map(String);
        }
      }
      navigate({ ...current, filters, page: 1 });
    },
    onPaginationChange: (updater) => {
      const next: PaginationState = functionalUpdate(updater, state.pagination);
      if (!config.pageSizes.includes(next.pageSize)) return;
      const sizeChanged = next.pageSize !== current.pageSize;
      navigate({ ...current, pageSize: next.pageSize, page: sizeChanged ? 1 : Math.max(1, next.pageIndex + 1) });
    },
  });

  return { table, query: current, isPending, reset };
}
