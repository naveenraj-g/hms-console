"use client";
// The column objects are stable but their getters return new values: opt out of the React Compiler's caching.
"use no memo";

import { ArrowDownUpIcon } from "lucide-react";
import type { ReactTable, RowData } from "@tanstack/react-table";
import { useTranslations } from "next-intl";
import { Button } from "@/components/ui/button";
import { DropdownMenu, DropdownMenuContent, DropdownMenuGroup, DropdownMenuItem, DropdownMenuLabel, DropdownMenuSeparator, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import type { DataTableFeatures } from "./features";

/** Sorting for the grid, which has no column headers to click: a menu of the columns that can sort, each ascending or descending. */
export function DataTableGridSort<TData extends RowData>({ table }: { table: ReactTable<DataTableFeatures, TData> }) {
  const t = useTranslations("table.sort");
  const columns = table.getAllLeafColumns().filter((column) => column.getCanSort());
  if (columns.length === 0) return null;

  return (
    <div className="flex justify-end">
      <DropdownMenu>
        <DropdownMenuTrigger render={<Button variant="outline" size="sm" />}>
          <ArrowDownUpIcon data-icon="inline-start" />
          {t("menu")}
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="min-w-48">
          {columns.map((column) => {
            const label = column.columnDef.meta?.label ?? column.id;
            const sorted = column.getIsSorted();
            return (
              <DropdownMenuGroup key={column.id}>
                <DropdownMenuLabel>{label}</DropdownMenuLabel>
                <DropdownMenuItem aria-checked={sorted === "asc"} onClick={() => column.toggleSorting(false)}>
                  {sorted === "asc" ? "✓ " : ""}
                  {t("asc")}
                </DropdownMenuItem>
                <DropdownMenuItem aria-checked={sorted === "desc"} onClick={() => column.toggleSorting(true)}>
                  {sorted === "desc" ? "✓ " : ""}
                  {t("desc")}
                </DropdownMenuItem>
              </DropdownMenuGroup>
            );
          })}
          {table.state.sorting.length > 0 ? (
            <>
              <DropdownMenuSeparator />
              <DropdownMenuItem onClick={() => table.resetSorting(true)}>{t("clear")}</DropdownMenuItem>
            </>
          ) : null}
        </DropdownMenuContent>
      </DropdownMenu>
    </div>
  );
}
