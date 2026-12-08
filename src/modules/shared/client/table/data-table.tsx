"use client";

import type { ReactNode } from "react";
import type { ReactTable } from "@tanstack/react-table";
import type { RowData } from "@tanstack/react-table";
import { useTranslations } from "next-intl";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { cn } from "@/lib/utils";
import type { DataTableFeatures } from "./features";
import { DataTableGrid, type DataTableGridOptions } from "./data-table-grid";
import { DataTableGridSort } from "./data-table-grid-sort";
import { DataTablePagination } from "./data-table-pagination";
import { TableLayoutContext, useTableLayout, type TableLayout } from "./use-table-layout";

interface DataTableProps<TData extends RowData> {
  table: ReactTable<DataTableFeatures, TData>;
  /** Accessible name of the table, already translated (e.g. "Patients"). */
  label: string;
  /** True while a new page is being fetched. The old rows stay visible, dimmed. */
  isPending?: boolean;
  /** Shown instead of the rows when there is nothing to show. */
  emptyState?: ReactNode;
  /** Search, filters, view options. Rendered above the table. */
  toolbar?: ReactNode;
  /** Bulk actions. Rendered below the table only while rows are selected. */
  actionBar?: ReactNode;
  pageSizes?: readonly number[];
  /**
   * Offers a grid of cards as a second layout (a toggle in the toolbar; the choice is `?layout=grid` in the address). `true`
   * builds each card from the columns; pass `{ renderCard }` for a card of the table's own.
   */
  grid?: boolean | DataTableGridOptions<TData>;
  /** The layout shown first. The table, unless a list reads better as cards. */
  defaultLayout?: TableLayout;
  /** The query parameter that holds the layout, for a page with more than one table (default `layout`). */
  layoutKey?: string;
  className?: string;
}

const ariaSort = (sorted: false | "asc" | "desc") =>
  sorted === "asc" ? "ascending" : sorted === "desc" ? "descending" : undefined;

/** Renders a table instance from `useDataTable` or `useServerDataTable`: as a table, or (when it offers one) as a grid of cards. */
export function DataTable<TData extends RowData>({
  table,
  label,
  isPending = false,
  emptyState,
  toolbar,
  actionBar,
  pageSizes,
  grid,
  layoutKey = "layout",
  defaultLayout = "table",
  className,
}: DataTableProps<TData>) {
  const [layout] = useTableLayout(layoutKey, defaultLayout);
  const showGrid = Boolean(grid) && layout === "grid";
  const selectedCount = Object.keys(table.state.rowSelection).length;

  return (
    <div className={cn("flex w-full flex-col gap-3", className)}>
      {/* The toolbar's layout toggle and view menu read this, so the table does not have to tell its toolbar. */}
      <TableLayoutContext value={{ enabled: Boolean(grid), layoutKey, defaultLayout }}>{toolbar}</TableLayoutContext>

      {showGrid ? (
        <>
          {/* No column headers to click in the grid, so sorting has a menu of its own. */}
          <DataTableGridSort table={table} />
          <DataTableGrid table={table} label={label} isPending={isPending} emptyState={emptyState} options={typeof grid === "object" ? grid : undefined} />
        </>
      ) : (
        <TableView table={table} label={label} isPending={isPending} emptyState={emptyState} />
      )}

      <DataTablePagination table={table} pageSizes={pageSizes} />
      {actionBar && selectedCount > 0 ? actionBar : null}
    </div>
  );
}

/** The rows as an HTML table, with sortable headers. */
function TableView<TData extends RowData>({
  table,
  label,
  isPending,
  emptyState,
}: {
  table: ReactTable<DataTableFeatures, TData>;
  label: string;
  isPending: boolean;
  emptyState?: ReactNode;
}) {
  const t = useTranslations("table");
  const rows = table.getRowModel().rows;
  const columnCount = table.getVisibleLeafColumns().length;

  return (
    <div className="relative rounded-lg border" aria-busy={isPending}>
      <Table aria-label={label} className={cn("transition-opacity", isPending && "opacity-60")}>
        <TableHeader>
          {table.getHeaderGroups().map((headerGroup) => (
            <TableRow key={headerGroup.id}>
              {headerGroup.headers.map((header) => (
                <TableHead
                  key={header.id}
                  colSpan={header.colSpan}
                  scope="col"
                  aria-sort={ariaSort(header.column.getIsSorted())}
                  className={header.column.columnDef.meta?.headerClassName}
                >
                  {header.isPlaceholder ? null : <table.FlexRender header={header} />}
                </TableHead>
              ))}
            </TableRow>
          ))}
        </TableHeader>

        <TableBody>
          {rows.length ? (
            rows.map((row) => (
              <TableRow key={row.id} data-state={row.getIsSelected() ? "selected" : undefined}>
                {row.getVisibleCells().map((cell) => (
                  <TableCell key={cell.id} className={cell.column.columnDef.meta?.className}>
                    <table.FlexRender cell={cell} />
                  </TableCell>
                ))}
              </TableRow>
            ))
          ) : (
            <TableRow className="hover:bg-transparent">
              <TableCell colSpan={columnCount} className="p-0">
                {emptyState ?? (
                  <div className="flex h-32 flex-col items-center justify-center gap-1 text-center">
                    <p className="text-sm font-medium">{t("states.empty")}</p>
                    <p className="text-sm text-muted-foreground">{t("states.emptyHint")}</p>
                  </div>
                )}
              </TableCell>
            </TableRow>
          )}
        </TableBody>
      </Table>

      {/* Announced by screen readers when a refresh starts. */}
      <p role="status" className="sr-only">
        {isPending ? t("states.refreshing") : ""}
      </p>
    </div>
  );
}
