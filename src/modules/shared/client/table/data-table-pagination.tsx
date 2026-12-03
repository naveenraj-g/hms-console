"use client";

import { ChevronLeftIcon, ChevronRightIcon, ChevronsLeftIcon, ChevronsRightIcon } from "lucide-react";
import type { ReactTable, RowData } from "@tanstack/react-table";
import { useFormatter, useTranslations } from "next-intl";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectGroup, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import type { DataTableFeatures } from "./features";

export const DEFAULT_PAGE_SIZES = [10, 20, 50] as const;

export function DataTablePagination<TData extends RowData>({
  table,
  pageSizes = DEFAULT_PAGE_SIZES,
}: {
  table: ReactTable<DataTableFeatures, TData>;
  pageSizes?: readonly number[];
}) {
  const t = useTranslations("table.pagination");
  const format = useFormatter();

  const { pageIndex, pageSize } = table.state.pagination;
  const total = table.getRowCount();
  const pageCount = Math.max(1, table.getPageCount());
  const shown = table.getRowModel().rows.length;
  const from = shown ? pageIndex * pageSize + 1 : 0;
  const to = shown ? pageIndex * pageSize + shown : 0;
  const selected = Object.keys(table.state.rowSelection).length;
  const items = pageSizes.map((size) => ({ value: String(size), label: String(size) }));

  return (
    <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
      <p className="text-sm text-muted-foreground" aria-live="polite">
        {total
          ? t("range", { from: format.number(from), to: format.number(to), total: format.number(total) })
          : t("empty")}
        {selected > 0 && <span className="ml-3">{t("selected", { count: selected })}</span>}
      </p>

      <div className="flex flex-wrap items-center gap-x-6 gap-y-2">
        <div className="flex items-center gap-2">
          <span id="rows-per-page" className="text-sm font-medium">
            {t("rowsPerPage")}
          </span>
          <Select
            items={items}
            value={String(pageSize)}
            onValueChange={(value) => value && table.setPageSize(Number(value))}
          >
            <SelectTrigger size="sm" className="w-[4.5rem]" aria-labelledby="rows-per-page">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectGroup>
                {items.map((item) => (
                  <SelectItem key={item.value} value={item.value}>
                    {item.label}
                  </SelectItem>
                ))}
              </SelectGroup>
            </SelectContent>
          </Select>
        </div>

        <p className="text-sm font-medium" aria-live="polite">
          {t("page", { page: format.number(pageIndex + 1), pages: format.number(pageCount) })}
        </p>

        <div className="flex items-center gap-1">
          <Button
            variant="outline"
            size="icon"
            aria-label={t("first")}
            disabled={!table.getCanPreviousPage()}
            onClick={() => table.firstPage()}
          >
            <ChevronsLeftIcon />
          </Button>
          <Button
            variant="outline"
            size="icon"
            aria-label={t("previous")}
            disabled={!table.getCanPreviousPage()}
            onClick={() => table.previousPage()}
          >
            <ChevronLeftIcon />
          </Button>
          <Button
            variant="outline"
            size="icon"
            aria-label={t("next")}
            disabled={!table.getCanNextPage()}
            onClick={() => table.nextPage()}
          >
            <ChevronRightIcon />
          </Button>
          <Button
            variant="outline"
            size="icon"
            aria-label={t("last")}
            disabled={!table.getCanNextPage()}
            onClick={() => table.lastPage()}
          >
            <ChevronsRightIcon />
          </Button>
        </div>
      </div>
    </div>
  );
}
