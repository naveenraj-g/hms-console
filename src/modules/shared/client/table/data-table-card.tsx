"use client";
// The row and column objects are stable but their getters return new values: opt out of the React Compiler's caching.
"use no memo";

import type { ReactTable, Row, RowData } from "@tanstack/react-table";
import { Card, CardContent, CardFooter, CardHeader } from "@/components/ui/card";
import type { DataTableFeatures } from "./features";

/**
 * One row as a card, built from the table's own columns, so every table gets a grid without a card of its own and the two
 * layouts always show the same things:
 *  - the title is the first column (or the one marked `meta.card: "title"`);
 *  - the "actions" column is the card's menu, top right, or a row at the bottom with `meta.card: "footer"` (for
 *    actions with words, which would squeeze the title);
 *  - columns with a filter (status, gender...) are shown as a row of badges under the title, unless marked `meta.card: "field"`;
 *  - `meta.card: "hidden"` leaves a column out; every other column is a label and its value, as the table cell draws it.
 * A table that needs a different card passes `renderCard` to `DataTable` instead.
 */
export function DataTableCard<TData extends RowData>({ table, row }: { table: ReactTable<DataTableFeatures, TData>; row: Row<DataTableFeatures, TData> }) {
  const cells = row.getAllCells().filter((cell) => cell.column.columnDef.meta?.card !== "hidden");
  const actions = cells.find((cell) => cell.column.id === "actions");
  const content = cells.filter((cell) => cell !== actions);
  const inFooter = actions?.column.columnDef.meta?.card === "footer";
  const title = content.find((cell) => cell.column.columnDef.meta?.card === "title") ?? content[0];
  const rest = content.filter((cell) => cell !== title);
  const isBadge = (cell: (typeof rest)[number]) => {
    const meta = cell.column.columnDef.meta;
    return meta?.card === "badge" || (meta?.card === undefined && meta?.filter?.variant === "multiSelect");
  };
  const badges = rest.filter(isBadge);
  const fields = rest.filter((cell) => !isBadge(cell));

  return (
    <Card size="sm" className="h-full">
      <CardHeader className="gap-2">
        <div className="flex items-start gap-2">
          <div className="min-w-0 flex-1 text-base font-medium wrap-break-word">{title ? <table.FlexRender cell={title} /> : null}</div>
          {actions && !inFooter ? (
            <div className="-me-1 -mt-1 shrink-0">
              <table.FlexRender cell={actions} />
            </div>
          ) : null}
        </div>
        {badges.length > 0 ? (
          <div className="flex flex-wrap items-center gap-1.5">
            {badges.map((cell) => (
              <span key={cell.id}>
                <table.FlexRender cell={cell} />
              </span>
            ))}
          </div>
        ) : null}
      </CardHeader>
      {fields.length > 0 ? (
        <CardContent>
          <dl className="grid grid-cols-2 gap-x-4 gap-y-2.5 text-sm">
            {fields.map((cell) => (
              <div key={cell.id} className="min-w-0">
                <dt className="text-xs text-muted-foreground">{cell.column.columnDef.meta?.label ?? cell.column.id}</dt>
                <dd className="wrap-break-word">
                  <table.FlexRender cell={cell} />
                </dd>
              </div>
            ))}
          </dl>
        </CardContent>
      ) : null}
      {actions && inFooter ? (
        <CardFooter className="mt-auto">
          <table.FlexRender cell={actions} />
        </CardFooter>
      ) : null}
    </Card>
  );
}
