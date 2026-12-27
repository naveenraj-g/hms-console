import { dateRangeToInstants } from "./date-range";

/**
 * Filters of a page whose data the SERVER reads: they travel in the address as `?f.<name>=...` (a list is comma separated, a
 * date range is "from~to"), the page parses them here and applies them before it sends anything to the browser. The
 * address is never trusted: a list keeps only the values the page allows, a range only its exact shape.
 */
export type UrlParams = Record<string, string | string[] | undefined>;

const raw = (params: UrlParams, name: string): string => {
  const value = params[`f.${name}`];
  return (Array.isArray(value) ? value[0] : value) ?? "";
};

/** The allowed values of a list filter, from `?f.<name>=a,b`. */
export function readListFilter(params: UrlParams, name: string, allowed: readonly string[]): string[] {
  return raw(params, name)
    .split(",")
    .filter((value) => allowed.includes(value));
}

/** A date range filter as its "from~to" text, "" when none or malformed (see `date-range.ts`). */
export function readRangeFilter(params: UrlParams, name: string): string {
  const { from, to } = dateRangeToInstants(raw(params, name));
  return from || to ? raw(params, name) : "";
}

/** True when the list is empty (no filter) or holds the value. */
export const matchesList = (value: string, selected: string[]): boolean => selected.length === 0 || selected.includes(value);

/** True when there is no range, or the instant (ISO text) falls inside it. */
export function inDateRange(instant: string, range: string): boolean {
  if (!range) return true;
  const { from, to } = dateRangeToInstants(range);
  const time = new Date(instant).getTime();
  if (Number.isNaN(time)) return false;
  return (!from || time >= new Date(from).getTime()) && (!to || time <= new Date(to).getTime());
}
