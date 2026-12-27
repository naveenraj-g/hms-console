import { clinicLocalToInstant } from "../datetime";

/**
 * A date-time range as ONE text ("from~to", each end a clinic-local "YYYY-MM-DDTHH:mm" or empty), so it fits one URL value
 * (`?f.ordered=...`) and one column-filter value. The browser writes it, the server reads it: never trust the URL, so
 * `dateRangeToInstants` accepts only that exact shape and ignores anything else.
 */
export const DATE_RANGE_SEPARATOR = "~";
const LOCAL = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/;

export function splitDateRange(value: string | undefined | null): [string, string] {
  const [from = "", to = ""] = (value ?? "").split(DATE_RANGE_SEPARATOR);
  return [LOCAL.test(from) ? from : "", LOCAL.test(to) ? to : ""];
}

export const joinDateRange = (from: string, to: string): string => (from || to ? `${from}${DATE_RANGE_SEPARATOR}${to}` : "");

/**
 * The range as UTC instants for a FHIR search (`ge` and `le`). The end is inclusive to the end of its minute. Undefined ends
 * are open. A malformed value gives no range at all.
 */
export function dateRangeToInstants(value: string | string[] | undefined | null): { from?: string; to?: string } {
  const [from, to] = splitDateRange(Array.isArray(value) ? value[0] : value);
  return {
    ...(from && { from: clinicLocalToInstant(from) }),
    ...(to && { to: new Date(new Date(clinicLocalToInstant(to)).getTime() + 59_999).toISOString() }),
  };
}
