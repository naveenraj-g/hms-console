"use client";

import { useCallback, useMemo, useTransition } from "react";
import { debounce, useQueryStates } from "nuqs";
import { functionalUpdate, useTable } from "@tanstack/react-table";
import type {
  ColumnDef,
  ColumnFiltersState,
  ColumnVisibilityState,
  PaginationState,
  RowData,
} from "@tanstack/react-table";
import {
  clearPatch,
  createTableParsers,
  lastPage,
  toTablePatch,
  toTableQuery,
  type TableQueryConfig,
} from "@/modules/shared/entities/table/search-params";
import { dataTableFeatures, type DataTableFeatures } from "./features";

/** How long to wait after the last keystroke before the URL (and so the server) is updated. */
const SEARCH_DEBOUNCE_MS = 300;

interface UseServerDataTableOptions<TData extends RowData> {
  /** Keep this reference stable (module scope or useMemo). */
  columns: ColumnDef<DataTableFeatures, TData>[];
  /** The current page of rows, already filtered, sorted and sliced by the server. */
  data: TData[];
  /** Total rows matching the query (all pages). Drives the page count. */
  rowCount: number;
  /** The same module-level config the server used with `parseTableQuery`. */
  config: TableQueryConfig;
  getRowId?: (row: TData, index: number) => string;
  initialColumnVisibility?: ColumnVisibilityState;
  enableRowSelection?: boolean;
}

/**
 * Server-side table whose single source of truth is the URL, managed by nuqs.
 *
 * Flow: the Server Component parses `searchParams` (`parseTableQuery`), fetches one page and renders
 * this table with the rows and `rowCount`. When the user sorts, searches, filters or pages, nuqs
 * updates the URL with `shallow: false`, so Next re-renders the Server Component with fresh rows.
 * Because state lives in the URL the view is shareable, survives a refresh and works with Back.
 *
 * - nuqs state updates instantly (the UI never waits for the server); `isPending` is true while the
 *   server responds so the table can dim and set `aria-busy`.
 * - Any change except paging resets to page 1, in the same URL update.
 * - Other query params on the page are left untouched.
 */
export function useServerDataTable<TData extends RowData>({
  columns,
  data,
  rowCount,
  config,
  getRowId,
  initialColumnVisibility = {},
  enableRowSelection = false,
}: UseServerDataTableOptions<TData>) {
  const [isPending, startTransition] = useTransition();
  const parsers = useMemo(() => createTableParsers(config), [config]);
  const [urlState, setUrlState] = useQueryStates(parsers, {
    shallow: false, // re-run the Server Component
    history: "replace", // no history entry per click or keystroke
    scroll: false,
    startTransition,
  });

  const query = useMemo(() => {
    const parsed = toTableQuery(urlState, config);
    // The server shows the last page when the URL asks for one past the end; mirror that here.
    return { ...parsed, page: Math.min(parsed.page, lastPage(rowCount, parsed.pageSize)) };
  }, [urlState, config, rowCount]);

  /** Clears the search and every filter in ONE URL update. Sort and page size are kept. */
  const reset = useCallback(() => void setUrlState(clearPatch(config)), [config, setUrlState]);

  const state = useMemo(
    () => ({
      sorting: query.sort,
      columnFilters: Object.entries(query.filters).map(([id, value]) => ({ id, value })),
      globalFilter: urlState[`${config.prefix ? `${config.prefix}.` : ""}q`] as string,
      pagination: { pageIndex: query.page - 1, pageSize: query.pageSize },
    }),
    [query, urlState, config.prefix],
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
      void setUrlState(toTablePatch({ sort, page: 1 }, config));
    },
    onGlobalFilterChange: (updater) => {
      const q = String(functionalUpdate(updater, state.globalFilter) ?? "");
      if (q === state.globalFilter) return;
      table.resetRowSelection(true); // the selected rows may no longer match the results
      void setUrlState(toTablePatch({ q, page: 1 }, config), {
        // Wait for the typing to pause; clearing the box applies at once.
        limitUrlUpdates: q === "" ? undefined : debounce(SEARCH_DEBOUNCE_MS),
      });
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
      void setUrlState(toTablePatch({ filters, page: 1 }, config));
    },
    onPaginationChange: (updater) => {
      const next: PaginationState = functionalUpdate(updater, state.pagination);
      if (!config.pageSizes.includes(next.pageSize)) return;
      const sizeChanged = next.pageSize !== query.pageSize;
      void setUrlState(
        toTablePatch({ pageSize: next.pageSize, page: sizeChanged ? 1 : Math.max(1, next.pageIndex + 1) }, config),
      );
    },
  });

  return { table, query, isPending, reset };
}
