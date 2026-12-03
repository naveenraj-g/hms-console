/**
 * URL <-> table query model for server-side tables, built on nuqs (`nuqs/server` is framework-free,
 * so the Server Component that fetches the rows and the Client Component that renders the table
 * share one definition).
 *
 * URL shape (defaults are omitted, so a default table has a clean URL):
 *   ?page=2&size=20&sort=name.asc,date.desc&q=ravi&f.status=completed,cancelled
 *
 * Everything coming from the URL is untrusted. The parsers clamp numbers, whitelist sortable and
 * filterable columns and cap lengths, so the result is safe to hand to a query builder.
 */
import { createLoader, createParser, type ParserMap } from "nuqs/server";

export interface SortRule {
  id: string;
  desc: boolean;
}

export interface TableQuery {
  /** 1-based page number. */
  page: number;
  pageSize: number;
  sort: SortRule[];
  /** Global search text (trimmed). */
  q: string;
  /** Multi-value column filters, keyed by column id. */
  filters: Record<string, string[]>;
}

export interface TableQueryConfig {
  /** Allowed page sizes. The first one is the default unless `defaultPageSize` is given. */
  pageSizes: readonly number[];
  defaultPageSize?: number;
  /** Column ids that may be sorted. Anything else in the URL is ignored. */
  sortableColumns: readonly string[];
  /** Column ids that may be filtered. Anything else in the URL is ignored. */
  filterableColumns: readonly string[];
  defaultSort?: readonly SortRule[];
  /** Namespaces the params (`<prefix>.page`, ...) when a page has more than one table. */
  prefix?: string;
  maxSearchLength?: number;
}

/** Flat nuqs state of one table: `page`, `size`, `sort`, `q` and one `f.<column>` per filter. */
export type TableQueryState = Record<string, unknown>;

const MAX_PAGE = 1_000_000;
const MAX_SORT_RULES = 3;
const MAX_FILTER_VALUES = 25;
const MAX_VALUE_LENGTH = 100;

const keyOf = (config: TableQueryConfig, name: string) => (config.prefix ? `${config.prefix}.${name}` : name);

export const filterKeyOf = (config: TableQueryConfig, columnId: string) => keyOf(config, `f.${columnId}`);

export function getDefaultPageSize(config: TableQueryConfig): number {
  return config.defaultPageSize ?? config.pageSizes[0];
}

const sameSort = (a: readonly SortRule[], b: readonly SortRule[]) =>
  a.length === b.length && a.every((rule, i) => rule.id === b[i].id && rule.desc === b[i].desc);

const sameList = (a: readonly string[], b: readonly string[]) => a.length === b.length && a.every((v, i) => v === b[i]);

/** nuqs parsers for one table. Keep `config` a module-level constant so the result is stable. */
export function createTableParsers(config: TableQueryConfig) {
  const defaultSort = (config.defaultSort ?? []).map((rule) => ({ ...rule }));
  const maxSearch = config.maxSearchLength ?? 100;

  const parsers: ParserMap = {
    [keyOf(config, "page")]: createParser<number>({
      parse: (value) => {
        const n = Number.parseInt(value, 10);
        return Number.isFinite(n) ? Math.min(Math.max(n, 1), MAX_PAGE) : null;
      },
      serialize: String,
    }).withDefault(1),

    [keyOf(config, "size")]: createParser<number>({
      parse: (value) => {
        const n = Number.parseInt(value, 10);
        return config.pageSizes.includes(n) ? n : null;
      },
      serialize: String,
    }).withDefault(getDefaultPageSize(config)),

    // `sort=` (present but empty) means "no sorting", which differs from "not in the URL" (default).
    [keyOf(config, "sort")]: createParser<SortRule[]>({
      parse: (value) => {
        if (value === "") return [];
        const seen = new Set<string>();
        const rules: SortRule[] = [];
        for (const part of value.split(",")) {
          const [id, direction] = part.trim().split(".");
          if (!id || !config.sortableColumns.includes(id) || seen.has(id)) continue;
          seen.add(id);
          rules.push({ id, desc: direction === "desc" });
          if (rules.length === MAX_SORT_RULES) break;
        }
        return rules.length ? rules : null; // nothing valid -> fall back to the default sort
      },
      serialize: (rules) => rules.map((r) => `${r.id}.${r.desc ? "desc" : "asc"}`).join(","),
      eq: sameSort,
    }).withDefault(defaultSort),

    // Not trimmed here: the input is bound to this value, trimming would eat the space between words
    // while typing. `toTableQuery` trims for the data source.
    [keyOf(config, "q")]: createParser<string>({
      parse: (value) => value.slice(0, maxSearch),
      serialize: (value) => value,
    }).withDefault(""),
  };

  for (const id of config.filterableColumns) {
    parsers[filterKeyOf(config, id)] = createParser<string[]>({
      parse: (value) => {
        const values = [...new Set(value.split(",").map((v) => v.trim()).filter(Boolean))]
          .map((v) => v.slice(0, MAX_VALUE_LENGTH))
          .slice(0, MAX_FILTER_VALUES);
        return values.length ? values : null;
      },
      serialize: (values) => values.join(","),
      eq: sameList,
    }).withDefault([]);
  }

  return parsers;
}

/** nuqs flat state -> the query shape used by data sources. */
export function toTableQuery(state: TableQueryState, config: TableQueryConfig): TableQuery {
  const filters: Record<string, string[]> = {};
  for (const id of config.filterableColumns) {
    const values = state[filterKeyOf(config, id)] as string[] | undefined;
    if (values?.length) filters[id] = values;
  }
  return {
    page: state[keyOf(config, "page")] as number,
    pageSize: state[keyOf(config, "size")] as number,
    sort: state[keyOf(config, "sort")] as SortRule[],
    q: String(state[keyOf(config, "q")] ?? "").trim(),
    filters,
  };
}

/** Patch for the nuqs setter. `null` removes the param (back to its default). */
export function toTablePatch(patch: Partial<TableQuery>, config: TableQueryConfig): TableQueryState {
  const out: TableQueryState = {};
  if (patch.page !== undefined) out[keyOf(config, "page")] = patch.page;
  if (patch.pageSize !== undefined) out[keyOf(config, "size")] = patch.pageSize;
  if (patch.sort !== undefined) out[keyOf(config, "sort")] = patch.sort;
  if (patch.q !== undefined) out[keyOf(config, "q")] = patch.q;
  if (patch.filters !== undefined) {
    for (const id of config.filterableColumns) out[filterKeyOf(config, id)] = patch.filters[id] ?? [];
  }
  return out;
}

/** Patch that clears the search and every filter and returns to page 1 (sort and page size are kept). */
export function clearPatch(config: TableQueryConfig): TableQueryState {
  const out: TableQueryState = { [keyOf(config, "page")]: null, [keyOf(config, "q")]: null };
  for (const id of config.filterableColumns) out[filterKeyOf(config, id)] = null;
  return out;
}

export type RawSearchParams = URLSearchParams | Record<string, string | string[] | undefined>;

const loaders = new WeakMap<TableQueryConfig, ReturnType<typeof createLoader>>();

/** Server side: parse and validate the page's `searchParams` (already awaited) into a query. */
export function parseTableQuery(raw: RawSearchParams, config: TableQueryConfig): TableQuery {
  let load = loaders.get(config);
  if (!load) {
    load = createLoader(createTableParsers(config));
    loaders.set(config, load);
  }
  return toTableQuery(load(raw), config);
}

export function hasActiveFilters(query: TableQuery): boolean {
  return query.q !== "" || Object.values(query.filters).some((values) => values.length > 0);
}

/** Last valid page for `rowCount` rows (at least 1). */
export function lastPage(rowCount: number, pageSize: number): number {
  return Math.max(1, Math.ceil(rowCount / pageSize));
}
