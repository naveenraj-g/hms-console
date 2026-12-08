"use client";

import { createContext } from "react";
import { parseAsStringLiteral, useQueryState } from "nuqs";

/** How a table's rows are drawn: the usual table, or one card per row (a grid). */
export const TABLE_LAYOUTS = ["table", "grid"] as const;
export type TableLayout = (typeof TABLE_LAYOUTS)[number];

// The default layout (the table, unless a list says otherwise) is left out of the address. Switching needs no round trip to
// the server (both layouts draw the same page of rows), so it is a client-side URL update like the rest of the page's query.
const parser = (fallback: TableLayout) => parseAsStringLiteral(TABLE_LAYOUTS).withDefault(fallback).withOptions({ history: "replace", scroll: false, clearOnDefault: true });
const parsers = { table: parser("table"), grid: parser("grid") };

/** The current layout (`?layout=`) and how to change it. `key` is the query parameter, for a page with several tables. */
export function useTableLayout(key = "layout", defaultLayout: TableLayout = "table") {
  return useQueryState(key, parsers[defaultLayout]);
}

/**
 * Tells the parts of a table (toolbar, view menu) whether the table offers a grid, without every table repeating it.
 * `DataTable` provides it around its toolbar.
 */
export const TableLayoutContext = createContext<{ enabled: boolean; layoutKey: string; defaultLayout: TableLayout }>({
  enabled: false,
  layoutKey: "layout",
  defaultLayout: "table",
});
