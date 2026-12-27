"use client";
// The column object below is stable but its getters return new values: opt out of the React Compiler's caching.
"use no memo";

import { CalendarRangeIcon } from "lucide-react";
import type { Column, RowData } from "@tanstack/react-table";
import { useTranslations } from "next-intl";
import { parseAsString, useQueryState } from "nuqs";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { useDateTime } from "@/modules/shared/client/datetime/use-date-time";
import { clinicClock, clinicLocalToInstant } from "@/modules/shared/entities/datetime";
import { joinDateRange, splitDateRange } from "@/modules/shared/entities/table/date-range";
import type { DataTableFeatures } from "./features";

/** The clinic-local text of an input for "now" moved by whole days (and to the start or end of that day). */
function localDay(offsetDays: number, edge: "start" | "end"): string {
  const day = clinicClock.custom(new Date(Date.now() + offsetDays * 86_400_000), "yyyy-MM-dd");
  return edge === "start" ? `${day}T00:00` : `${day}T23:59`;
}

/**
 * The control: a button and a small panel with From and To (date and time) and quick choices (today, the last 7 days, the last
 * 30 days). `value` is one "from~to" text ("" for none); `onChange` gets the new text ("" to clear).
 */
export function DateRangeFilter({ title, value, onChange }: { title: string; value: string; onChange: (value: string) => void }) {
  const t = useTranslations("table.filter.dateRange");
  const clock = useDateTime();
  const [from, to] = splitDateRange(value);
  const active = Boolean(from || to);
  const set = (nextFrom: string, nextTo: string) => onChange(joinDateRange(nextFrom, nextTo));
  const shown = (local: string) => clock.shortDateTime(clinicLocalToInstant(local));
  const summary = from && to ? t("between", { from: shown(from), to: shown(to) }) : from ? t("since", { from: shown(from) }) : to ? t("until", { to: shown(to) }) : "";

  return (
    <Popover>
      <PopoverTrigger render={<Button variant="outline" size="sm" className="border-dashed" />}>
        <CalendarRangeIcon data-icon="inline-start" />
        {title}
        {active ? (
          <>
            <span aria-hidden="true" className="mx-1 h-4 w-px bg-border" />
            <Badge variant="secondary" className="max-w-56 truncate">
              {summary}
            </Badge>
          </>
        ) : null}
      </PopoverTrigger>
      <PopoverContent className="w-80 gap-3" align="start">
        <div className="flex flex-wrap gap-2">
          <Button type="button" size="sm" variant="outline" onClick={() => set(localDay(0, "start"), localDay(0, "end"))}>
            {t("today")}
          </Button>
          <Button type="button" size="sm" variant="outline" onClick={() => set(localDay(-6, "start"), localDay(0, "end"))}>
            {t("last7")}
          </Button>
          <Button type="button" size="sm" variant="outline" onClick={() => set(localDay(-29, "start"), localDay(0, "end"))}>
            {t("last30")}
          </Button>
        </div>
        <label className="flex flex-col gap-1 text-sm font-medium">
          {t("from")}
          <Input type="datetime-local" value={from} max={to || undefined} onChange={(event) => set(event.target.value, to)} />
        </label>
        <label className="flex flex-col gap-1 text-sm font-medium">
          {t("to")}
          <Input type="datetime-local" value={to} min={from || undefined} onChange={(event) => set(from, event.target.value)} />
        </label>
        {active ? (
          <Button type="button" size="sm" variant="ghost" onClick={() => onChange("")}>
            {t("clear")}
          </Button>
        ) : null}
      </PopoverContent>
    </Popover>
  );
}

/** The filter of a column whose state lives in the table (client tables, or server tables: the table keeps it in the URL). */
export function DataTableDateRangeFilter<TData extends RowData, TValue>({ column, title }: { column: Column<DataTableFeatures, TData, TValue>; title: string }) {
  const value = ((column.getFilterValue() as string[] | undefined) ?? [])[0] ?? "";
  return <DateRangeFilter title={title} value={value} onChange={(next) => column.setFilterValue(next ? [next] : undefined)} />;
}

/**
 * The filter of a page whose data is read by the SERVER: the range is the URL value `?<param>=from~to`, the page re-renders
 * and the server reads only what falls in the range (it parses it with `dateRangeToInstants`). Renders inside <Suspense>.
 */
export function DataTableUrlDateRangeFilter({ title, param }: { title: string; param: string }) {
  const [value, setValue] = useQueryState(param, parseAsString.withOptions({ shallow: false, history: "replace" }));
  return <DateRangeFilter title={title} value={value ?? ""} onChange={(next) => void setValue(next || null)} />;
}
