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
  filter?:
    | {
        variant: "multiSelect";
        options: Option[];
        /**
         * What the filter button shows once something is selected. "labels" (default) lists the chosen
         * names ("2 selected" past two); "count" shows only the number, for filters with long names
         * or many options so the toolbar does not overflow the row.
         */
        display?: "labels" | "count";
      }
    /** A date-time range: the column holds an instant (ISO text). The filter state is one "from~to" text (see `entities/table/date-range.ts`). */
    | { variant: "dateRange" };
  /**
   * How the column appears on a card in the grid layout (see `DataTableCard`): "title" is the card's heading (default: the first
   * column), "badge" shows it with the status badges under the title (default for a column with a filter), "field" is a label
   * and its value (default for everything else), "hidden" leaves it off the card.
   */
  card?: "title" | "badge" | "field" | "footer" | "hidden";
  /** Extra classes for the cell, e.g. alignment or width. */
  className?: string;
  headerClassName?: string;
}
