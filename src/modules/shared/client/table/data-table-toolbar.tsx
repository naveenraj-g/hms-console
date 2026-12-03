"use client";

import { SearchIcon, XIcon } from "lucide-react";
import { useState, type ReactNode } from "react";
import type { ReactTable, RowData } from "@tanstack/react-table";
import { useTranslations } from "next-intl";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Spinner } from "@/components/ui/spinner";
import { DataTableFacetedFilter } from "./data-table-faceted-filter";
import { DataTableViewOptions } from "./data-table-view-options";
import type { DataTableFeatures } from "./features";
import { useDebouncedCallback } from "./use-debounced-callback";

const SEARCH_DELAY_MS = 300;

interface DataTableToolbarProps<TData extends RowData> {
  table: ReactTable<DataTableFeatures, TData>;
  /** Already translated. */
  searchPlaceholder?: string;
  /** True while a server round-trip is running. Shows a small spinner. */
  isPending?: boolean;
  /**
   * Clears search and filters. Server tables pass `reset` from `useServerDataTable` so it is ONE
   * navigation; the default (client tables) clears both through the table instance.
   */
  onReset?: () => void;
  /** Extra buttons, rendered after the filters. */
  children?: ReactNode;
}

/** Global search, one filter per column that declares `meta.filter`, reset and the view menu. */
export function DataTableToolbar<TData extends RowData>({
  table,
  searchPlaceholder,
  isPending = false,
  onReset,
  children,
}: DataTableToolbarProps<TData>) {
  const t = useTranslations("table");

  const committed = String(table.state.globalFilter ?? "");
  const [draft, setDraft] = useState(committed);
  const [seen, setSeen] = useState(committed);
  const [lastSent, setLastSent] = useState(committed);

  // The committed search can change from outside (reset, back button). Adopt it, but never let our
  // own debounced commit, which arrives a moment later, overwrite what the user typed since.
  if (committed !== seen) {
    setSeen(committed);
    if (committed !== lastSent) {
      setLastSent(committed);
      setDraft(committed);
    }
  }

  const commit = useDebouncedCallback((value: string) => {
    const next = value.trim();
    setLastSent(next);
    table.setGlobalFilter(next || undefined);
  }, SEARCH_DELAY_MS);

  const filterColumns = table.getAllLeafColumns().filter((c) => c.columnDef.meta?.filter?.variant === "multiSelect");
  const hasActiveFilters = committed !== "" || table.state.columnFilters.length > 0;

  function reset() {
    setDraft("");
    if (onReset) return onReset();
    table.setColumnFilters([]);
    table.setGlobalFilter(undefined);
  }

  return (
    <div className="flex flex-wrap items-center gap-2">
      <div className="relative w-full sm:w-64">
        <SearchIcon
          aria-hidden="true"
          className="pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-muted-foreground"
        />
        <Input
          type="search"
          value={draft}
          placeholder={searchPlaceholder ?? t("search.placeholder")}
          aria-label={t("search.label")}
          className="pl-8"
          onChange={(event) => {
            setDraft(event.target.value);
            commit(event.target.value);
          }}
        />
      </div>

      {filterColumns.map((column) => (
        <DataTableFacetedFilter
          key={column.id}
          column={column}
          title={column.columnDef.meta?.label ?? column.id}
          options={column.columnDef.meta?.filter?.options ?? []}
        />
      ))}

      {hasActiveFilters && (
        <Button variant="ghost" size="sm" onClick={reset}>
          {t("filter.reset")}
          <XIcon data-icon="inline-end" />
        </Button>
      )}

      {isPending && <Spinner aria-label={t("states.refreshing")} />}

      {children}
      <DataTableViewOptions table={table} />
    </div>
  );
}
