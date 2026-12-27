"use client";

import { SearchIcon, XIcon } from "lucide-react";
import type { ReactNode } from "react";
import type { ReactTable, RowData } from "@tanstack/react-table";
import { useTranslations } from "next-intl";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Spinner } from "@/components/ui/spinner";
import { DataTableDateRangeFilter } from "./data-table-date-range-filter";
import { DataTableFacetedFilter } from "./data-table-faceted-filter";
import { DataTableLayoutToggle } from "./data-table-layout-toggle";
import { DataTableViewOptions } from "./data-table-view-options";
import type { DataTableFeatures } from "./features";

interface DataTableToolbarProps<TData extends RowData> {
  table: ReactTable<DataTableFeatures, TData>;
  /** Already translated. */
  searchPlaceholder?: string;
  /** Show the search box (default). Turn it off for a list with nothing to search by text. */
  search?: boolean;
  /** True while a server round-trip is running. Shows a small spinner. */
  isPending?: boolean;
  /**
   * Clears search and filters. Server tables pass `reset` from `useServerDataTable` so it is ONE
   * URL update; the default (client tables) clears both through the table instance.
   */
  onReset?: () => void;
  /** Extra buttons, rendered after the filters. */
  children?: ReactNode;
}

/** Global search, one filter per column that declares `meta.filter`, reset and the view menu. */
export function DataTableToolbar<TData extends RowData>({
  table,
  searchPlaceholder,
  search: showSearch = true,
  isPending = false,
  onReset,
  children,
}: DataTableToolbarProps<TData>) {
  const t = useTranslations("table");

  // The input is bound straight to the table state. Server tables keep that state in the URL
  // (nuqs updates it instantly and debounces the server request), so no local draft is needed.
  const search = String(table.state.globalFilter ?? "");
  const filterColumns = table.getAllLeafColumns().filter((c) => c.columnDef.meta?.filter !== undefined);
  const hasActiveFilters = search !== "" || table.state.columnFilters.length > 0;

  function reset() {
    if (onReset) return onReset();
    table.setColumnFilters([]);
    table.setGlobalFilter(undefined);
  }

  return (
    <div className="flex flex-wrap items-center gap-2">
      {showSearch ? (
        <div className="relative w-full sm:w-64">
          <SearchIcon
            aria-hidden="true"
            className="pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-muted-foreground"
          />
          <Input
            type="search"
            value={search}
            placeholder={searchPlaceholder ?? t("search.placeholder")}
            aria-label={t("search.label")}
            className="pl-8"
            onChange={(event) => table.setGlobalFilter(event.target.value)}
          />
        </div>
      ) : null}

      {filterColumns.map((column) => {
        const filter = column.columnDef.meta?.filter;
        const title = column.columnDef.meta?.label ?? column.id;
        if (filter?.variant === "dateRange") return <DataTableDateRangeFilter key={column.id} column={column} title={title} />;
        return <DataTableFacetedFilter key={column.id} column={column} title={title} options={filter?.options ?? []} display={filter?.display} />;
      })}

      {hasActiveFilters && (
        <Button variant="ghost" size="sm" onClick={reset}>
          {t("filter.reset")}
          <XIcon data-icon="inline-end" />
        </Button>
      )}

      {isPending && <Spinner aria-label={t("states.refreshing")} />}

      {children}
      <div className="ml-auto flex items-center gap-2">
        <DataTableLayoutToggle />
        <DataTableViewOptions table={table} />
      </div>
    </div>
  );
}
