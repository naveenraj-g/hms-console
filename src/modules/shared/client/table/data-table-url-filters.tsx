"use client";

import { XIcon } from "lucide-react";
import { useTranslations } from "next-intl";
import { parseAsArrayOf, parseAsString, useQueryStates } from "nuqs";
import { Button } from "@/components/ui/button";
import { DateRangeFilter } from "./data-table-date-range-filter";
import { FacetedFilter } from "./data-table-faceted-filter";
import type { Option } from "./types";

/** One filter of a page the server reads: a list of choices, or a date range. `param` is the name after `f.` in the address. */
export type UrlFilter =
  | { kind: "list"; param: string; title: string; options: Option[]; display?: "labels" | "count" }
  | { kind: "range"; param: string; title: string };

/**
 * The filters in the toolbar of a table whose rows the SERVER filters: each one reads and writes `?f.<param>=...` and the page
 * renders again, so the server sends only the matching rows. A "Reset" appears when any is set. Renders inside <Suspense>.
 */
export function DataTableUrlFilters({ filters }: { filters: UrlFilter[] }) {
  const t = useTranslations("table.filter");
  const parsers = Object.fromEntries(filters.map((filter) => [`f.${filter.param}`, filter.kind === "list" ? parseAsArrayOf(parseAsString) : parseAsString]));
  const [values, setValues] = useQueryStates(parsers, { shallow: false, history: "replace" });
  const active = Object.values(values).some((value) => (Array.isArray(value) ? value.length > 0 : Boolean(value)));

  return (
    <>
      {filters.map((filter) => {
        const key = `f.${filter.param}`;
        const value = values[key];
        if (filter.kind === "range") return <DateRangeFilter key={key} title={filter.title} value={typeof value === "string" ? value : ""} onChange={(next) => void setValues({ [key]: next || null })} />;
        const selected = Array.isArray(value) ? value : [];
        return <FacetedFilter key={key} title={filter.title} options={filter.options} display={filter.display} selected={selected} onChange={(next) => void setValues({ [key]: next.length ? next : null })} />;
      })}
      {active ? (
        <Button variant="ghost" size="sm" onClick={() => void setValues(Object.fromEntries(filters.map((filter) => [`f.${filter.param}`, null])))}>
          {t("reset")}
          <XIcon data-icon="inline-end" />
        </Button>
      ) : null}
    </>
  );
}
