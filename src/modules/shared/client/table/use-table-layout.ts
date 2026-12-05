"use client";

import { createContext } from "react";
import { parseAsStringLiteral, useQueryState } from "nuqs";

/** How a table's rows are drawn: the usual table, or one card per row (a grid). */
export const TABLE_LAYOUTS = ["table", "grid"] as const;
export type TableLayout = (typeof TABLE_LAYOUTS)[number];

// The table is the default and is left out of the address. Switching needs no round trip to the server (both layouts draw the
// same page of rows), so it is a client-side URL update like the rest of the page's query.
const layoutParser = parseAsStringLiteral(TABLE_LAYOUTS).withDefault("table").withOptions({ history: "replace", scroll: false, clearOnDefault: true });

/** The current layout (`?layout=grid`) and how to change it. `key` is the query parameter, for a page with several tables. */
export function useTableLayout(key = "layout") {
  return useQueryState(key, layoutParser);
}

/**
 * Tells the parts of a table (toolbar, view menu) whether the table offers a grid, without every table repeating it.
 * `DataTable` provides it around its toolbar.
 */
export const TableLayoutContext = createContext<{ enabled: boolean; layoutKey: string }>({ enabled: false, layoutKey: "layout" });
