/**
 * URL <-> table query model for server-side tables. Framework-free, so the Server Component that
 * fetches the rows and the Client Component that renders the table share one definition.
 *
 * URL shape (defaults are omitted, so a default table has a clean URL):
 *   ?page=2&size=20&sort=name.asc,date.desc&q=ravi&f.status=completed,cancelled
 *
 * Everything coming from the URL is untrusted. Parsing clamps numbers, whitelists sortable and
 * filterable columns, and caps lengths, so the result is safe to hand to a query builder.
 */

export interface SortRule {
  id: string;
  desc: boolean;
}

export interface TableQuery {
  /** 1-based page number. */
  page: number;
  pageSize: number;
  sort: SortRule[];
  /** Global search text. */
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

export type RawSearchParams =
  | URLSearchParams
  | Record<string, string | string[] | undefined>;

const MAX_PAGE = 1_000_000;
const MAX_SORT_RULES = 3;
const MAX_FILTER_VALUES = 25;
const MAX_VALUE_LENGTH = 100;

const key = (config: TableQueryConfig, name: string) =>
  config.prefix ? `${config.prefix}.${name}` : name;

function first(raw: RawSearchParams, name: string): string | undefined {
  if (raw instanceof URLSearchParams) return raw.get(name) ?? undefined;
  const value = raw[name];
  return Array.isArray(value) ? value[0] : value;
}

function has(raw: RawSearchParams, name: string): boolean {
  return raw instanceof URLSearchParams ? raw.has(name) : name in raw && raw[name] !== undefined;
}

export function getDefaultPageSize(config: TableQueryConfig): number {
  return config.defaultPageSize ?? config.pageSizes[0];
}

function defaultSortOf(config: TableQueryConfig): SortRule[] {
  return (config.defaultSort ?? []).map((rule) => ({ ...rule }));
}

/** Turns `name.asc,date.desc` into rules, dropping unknown columns and duplicates. */
function parseSort(value: string, config: TableQueryConfig): SortRule[] {
  const seen = new Set<string>();
  const rules: SortRule[] = [];
  for (const part of value.split(",")) {
    const [id, direction] = part.trim().split(".");
    if (!id || !config.sortableColumns.includes(id) || seen.has(id)) continue;
    seen.add(id);
    rules.push({ id, desc: direction === "desc" });
    if (rules.length === MAX_SORT_RULES) break;
  }
  return rules;
}

export function parseTableQuery(raw: RawSearchParams, config: TableQueryConfig): TableQuery {
  const pageNumber = Number.parseInt(first(raw, key(config, "page")) ?? "", 10);
  const page = Number.isFinite(pageNumber) ? Math.min(Math.max(pageNumber, 1), MAX_PAGE) : 1;

  const sizeNumber = Number.parseInt(first(raw, key(config, "size")) ?? "", 10);
  const pageSize = config.pageSizes.includes(sizeNumber) ? sizeNumber : getDefaultPageSize(config);

  // `sort=` (present but empty) means "no sorting", which differs from "not in the URL" (default).
  const sortParam = first(raw, key(config, "sort"));
  const sort = has(raw, key(config, "sort")) ? parseSort(sortParam ?? "", config) : defaultSortOf(config);

  const q = (first(raw, key(config, "q")) ?? "").trim().slice(0, config.maxSearchLength ?? 100);

  const filters: Record<string, string[]> = {};
  for (const id of config.filterableColumns) {
    const value = first(raw, key(config, `f.${id}`));
    if (!value) continue;
    const values = [...new Set(value.split(",").map((v) => v.trim()).filter(Boolean))]
      .map((v) => v.slice(0, MAX_VALUE_LENGTH))
      .slice(0, MAX_FILTER_VALUES);
    if (values.length) filters[id] = values;
  }

  return { page, pageSize, sort, q, filters };
}

const sameSort = (a: readonly SortRule[], b: readonly SortRule[]) =>
  a.length === b.length && a.every((rule, i) => rule.id === b[i].id && rule.desc === b[i].desc);

/** Query -> URL params owned by this table. Defaults are omitted. */
export function serializeTableQuery(query: TableQuery, config: TableQueryConfig): URLSearchParams {
  const params = new URLSearchParams();

  if (query.page > 1) params.set(key(config, "page"), String(query.page));
  if (query.pageSize !== getDefaultPageSize(config)) params.set(key(config, "size"), String(query.pageSize));
  if (!sameSort(query.sort, defaultSortOf(config))) {
    params.set(key(config, "sort"), query.sort.map((r) => `${r.id}.${r.desc ? "desc" : "asc"}`).join(","));
  }
  if (query.q) params.set(key(config, "q"), query.q);
  for (const id of config.filterableColumns) {
    const values = query.filters[id];
    if (values?.length) params.set(key(config, `f.${id}`), values.join(","));
  }
  return params;
}

/** The param names this table owns, so other params on the page can be left untouched. */
export function ownedParamNames(config: TableQueryConfig): string[] {
  return [
    key(config, "page"),
    key(config, "size"),
    key(config, "sort"),
    key(config, "q"),
    ...config.filterableColumns.map((id) => key(config, `f.${id}`)),
  ];
}

/** Query with every filter, the search and the page reset (sort and page size are kept). */
export function clearedQuery(query: TableQuery): TableQuery {
  return { ...query, page: 1, q: "", filters: {} };
}

export function hasActiveFilters(query: TableQuery): boolean {
  return query.q !== "" || Object.values(query.filters).some((values) => values.length > 0);
}

/** Last valid page for `rowCount` rows (at least 1). */
export function lastPage(rowCount: number, pageSize: number): number {
  return Math.max(1, Math.ceil(rowCount / pageSize));
}
