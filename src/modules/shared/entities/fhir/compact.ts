/**
 * Helpers for the FHIR wire format. Framework-free.
 *
 * A FHIR server refuses empty strings ("value cannot be empty"), empty lists and empty objects, while
 * a form is full of them (every input holds "" until filled in). `compact` removes everything that carries
 * no information before a document is sent. `false` and `0` do carry information and are kept.
 * GraphQL returns `null` for a missing element; `stripNulls` turns those into `undefined` when reading.
 */

/** Recursively drops empty strings (after trimming), null, undefined, empty arrays and empty objects. */
export function compact<T>(value: T): T | undefined {
  if (value === null || value === undefined) return undefined;

  if (typeof value === "string") {
    const trimmed = value.trim();
    return (trimmed === "" ? undefined : trimmed) as T | undefined;
  }

  if (Array.isArray(value)) {
    const items = value.map((item) => compact(item)).filter((item) => item !== undefined);
    return (items.length === 0 ? undefined : items) as T | undefined;
  }

  if (typeof value === "object") {
    const entries = Object.entries(value as Record<string, unknown>)
      .map(([key, item]) => [key, compact(item)] as const)
      .filter(([, item]) => item !== undefined);
    return (entries.length === 0 ? undefined : Object.fromEntries(entries)) as T | undefined;
  }

  return value;
}

/** Recursively turns `null` into `undefined` (GraphQL's "no value"), and drops `__typename`. */
export function stripNulls<T>(value: T): T {
  if (value === null) return undefined as T;
  if (Array.isArray(value)) return value.map((item) => stripNulls(item)) as T;
  if (typeof value === "object" && value !== null) {
    return Object.fromEntries(
      Object.entries(value as Record<string, unknown>)
        .filter(([key]) => key !== "__typename")
        .map(([key, item]) => [key, stripNulls(item)]),
    ) as T;
  }
  return value;
}

/** Splits a text on line breaks into trimmed, non-empty lines. */
export const splitLines = (value: string): string[] =>
  value
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean);

/** Splits a text on whitespace into words. */
export const splitWords = (value: string): string[] => value.split(/\s+/).filter(Boolean);
