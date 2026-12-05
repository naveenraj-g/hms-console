"use client";

import type { ReactNode } from "react";
import type { ReactTable, RowData } from "@tanstack/react-table";
import { useTranslations } from "next-intl";
import { cn } from "@/lib/utils";
import { DataTableCard } from "./data-table-card";
import type { DataTableFeatures } from "./features";

/** What a table can change about its grid. Everything is optional: the default is a card built from the columns. */
export interface DataTableGridOptions<TData extends RowData> {
  /** Draws a row as a card of its own, instead of the one built from the columns. */
  renderCard?: (row: TData) => ReactNode;
  /** Grid columns by screen width, as Tailwind classes (default: 1, 2 from `sm`, 3 from `xl`). */
  className?: string;
}

/** The current page of rows as a grid of cards. It shows exactly the rows the table would. */
export function DataTableGrid<TData extends RowData>({
  table,
  label,
  isPending = false,
  emptyState,
  options,
}: {
  table: ReactTable<DataTableFeatures, TData>;
  /** Accessible name of the list, already translated. */
  label: string;
  isPending?: boolean;
  emptyState?: ReactNode;
  options?: DataTableGridOptions<TData>;
}) {
  const t = useTranslations("table");
  const rows = table.getRowModel().rows;

  if (rows.length === 0) {
    return (
      <div className="rounded-lg border">
        {emptyState ?? (
          <div className="flex h-32 flex-col items-center justify-center gap-1 text-center">
            <p className="text-sm font-medium">{t("states.empty")}</p>
            <p className="text-sm text-muted-foreground">{t("states.emptyHint")}</p>
          </div>
        )}
      </div>
    );
  }

  return (
    <div aria-busy={isPending}>
      <ul aria-label={label} className={cn("grid gap-3 transition-opacity", options?.className ?? "grid-cols-1 sm:grid-cols-2 xl:grid-cols-3", isPending && "opacity-60")}>
        {rows.map((row) => (
          <li key={row.id} className="min-w-0">
            {options?.renderCard ? options.renderCard(row.original) : <DataTableCard table={table} row={row} />}
          </li>
        ))}
      </ul>
      {/* Announced by screen readers when a refresh starts. */}
      <p role="status" className="sr-only">
        {isPending ? t("states.refreshing") : ""}
      </p>
    </div>
  );
}
