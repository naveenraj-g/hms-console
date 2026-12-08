"use client";

import { useContext } from "react";
import { LayoutGridIcon, Table2Icon } from "lucide-react";
import { useTranslations } from "next-intl";
import { Button } from "@/components/ui/button";
import { TableLayoutContext, useTableLayout } from "./use-table-layout";

/**
 * Two icon buttons that switch the table between its table and grid layouts. It shows only inside a `DataTable` that offers
 * a grid, and keeps the choice in the address (`?layout=grid`), so it survives a refresh and can be shared.
 */
export function DataTableLayoutToggle() {
  const t = useTranslations("table.layout");
  const { enabled, layoutKey, defaultLayout } = useContext(TableLayoutContext);
  const [layout, setLayout] = useTableLayout(layoutKey, defaultLayout);

  if (!enabled) return null;

  return (
    <div role="group" aria-label={t("label")} className="flex items-center gap-0.5 rounded-lg border p-0.5">
      <Button type="button" size="icon-sm" variant={layout === "table" ? "secondary" : "ghost"} aria-pressed={layout === "table"} aria-label={t("table")} title={t("table")} onClick={() => void setLayout("table")}>
        <Table2Icon />
      </Button>
      <Button type="button" size="icon-sm" variant={layout === "grid" ? "secondary" : "ghost"} aria-pressed={layout === "grid"} aria-label={t("grid")} title={t("grid")} onClick={() => void setLayout("grid")}>
        <LayoutGridIcon />
      </Button>
    </div>
  );
}
