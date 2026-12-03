import type { ComponentType, SVGProps } from "react";

export interface Option {
  /** Already translated, shown to the user. */
  label: string;
  /** Stored in the filter state and the URL. Keep it stable (an id or code, not a translation). */
  value: string;
  icon?: ComponentType<SVGProps<SVGSVGElement>>;
}

/** Our own data on a column definition (`meta`). Typed through `tableFeatures({ columnMeta })`. */
export interface DataTableColumnMeta {
  /** Human name used by the view menu, filter buttons and screen readers. Already translated. */
  label?: string;
  /** Renders a filter control in the toolbar for this column. */
  filter?: {
    variant: "multiSelect";
    options: Option[];
    /**
     * What the filter button shows once something is selected. "labels" (default) lists the chosen
     * names ("2 selected" past two); "count" shows only the number, for filters with long names
     * or many options so the toolbar does not overflow the row.
     */
    display?: "labels" | "count";
  };
  /** Extra classes for the cell, e.g. alignment or width. */
  className?: string;
  headerClassName?: string;
}
