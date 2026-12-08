"use client";
// React Compiler caches a component when its props are unchanged. The column / row / table objects
// below are stable but their getters return new values, so opt out or the UI shows stale state.
"use no memo";

import { useContext } from "react";
import { Settings2Icon } from "lucide-react";
import type { ReactTable, RowData } from "@tanstack/react-table";
import { useTranslations } from "next-intl";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuCheckboxItem,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuLabel,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import type { DataTableFeatures } from "./features";
import { TableLayoutContext, useTableLayout } from "./use-table-layout";

/** Menu to show or hide columns. Columns with `enableHiding: false` are not listed. */
export function DataTableViewOptions<TData extends RowData>({ table }: { table: ReactTable<DataTableFeatures, TData> }) {
  const t = useTranslations("table.view");
  const columns = table.getAllLeafColumns().filter((column) => column.getCanHide());
  const { enabled, layoutKey, defaultLayout } = useContext(TableLayoutContext);
  const [layout] = useTableLayout(layoutKey, defaultLayout);

  // The grid draws the same things on every card, so showing or hiding columns means nothing there.
  if (!columns.length || (enabled && layout === "grid")) return null;

  return (
    <DropdownMenu>
      <DropdownMenuTrigger render={<Button variant="outline" size="sm" />}>
        <Settings2Icon data-icon="inline-start" />
        {t("trigger")}
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="min-w-44">
        <DropdownMenuGroup>
          <DropdownMenuLabel>{t("columns")}</DropdownMenuLabel>
          {columns.map((column) => (
            <DropdownMenuCheckboxItem
              key={column.id}
              checked={column.getIsVisible()}
              onCheckedChange={(visible) => column.toggleVisibility(visible)}
            >
              {column.columnDef.meta?.label ?? column.id}
            </DropdownMenuCheckboxItem>
          ))}
        </DropdownMenuGroup>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
