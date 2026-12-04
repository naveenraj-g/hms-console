import type { Actor } from "@/modules/shared/entities/auth/actor";
import { lastPage, type TableQuery, type TableQueryConfig } from "@/modules/shared/entities/table/search-params";

/** One page of a list, with the total across all pages. */
export interface Page<T> {
  items: T[];
  total: number;
}

/** The most rows one request may ask for, whatever the caller sends. */
export const MAX_PAGE_SIZE = 100;

/** The list query every FHIR resource shares: text search, named filters, paging and one sort rule. */
export interface ListQuery<Sort extends string = string> {
  /** Text typed in the table's search box (what it matches is decided per resource). */
  search: string;
  /** Selected values per filter id (several values for one filter mean "any of them"). */
  filters: Record<string, string[]>;
  /** 1-based. */
  page: number;
  pageSize: number;
  sort?: { field: Sort; desc: boolean };
}

/**
 * What the application needs from the data of one FHIR resource (the "port"). The tenant comes from the actor's
 * token. `Form` is the model a form edits, `Entity` the stored record (the form plus its server fields).
 */
export interface ResourceService<Entity, Form, Sort extends string = string> {
  list(actor: Actor, query: ListQuery<Sort>): Promise<Page<Entity>>;
  get(actor: Actor, id: string): Promise<Entity>;
  create(actor: Actor, command: Form): Promise<Entity>;
  /** Replaces what the form edits; elements left empty are removed from the record. */
  update(actor: Actor, id: string, command: Form): Promise<Entity>;
  delete(actor: Actor, id: string): Promise<void>;
}

/** A filter value from the URL is passed to a FHIR search, so only plain token characters are let through. */
const SAFE_FILTER_VALUE = /^[A-Za-z0-9_.\-|:/]{1,100}$/;

/**
 * URL table query (already validated by `parseTableQuery`) to the domain list query. Filters and the sort
 * column are kept only if the config allows them, and filter values only if they look like plain tokens.
 */
export function toListQuery<Sort extends string>(query: TableQuery, config: Pick<TableQueryConfig, "sortableColumns" | "filterableColumns">): ListQuery<Sort> {
  const filters: Record<string, string[]> = {};
  for (const id of config.filterableColumns) {
    const values = (query.filters[id] ?? []).filter((value) => SAFE_FILTER_VALUE.test(value));
    if (values.length > 0) filters[id] = values;
  }
  const first = query.sort[0];
  return {
    search: query.q,
    filters,
    page: query.page,
    pageSize: query.pageSize,
    sort: first && config.sortableColumns.includes(first.id) ? { field: first.id as Sort, desc: first.desc } : undefined,
  };
}

/** The list use case body: trims the search and keeps the page and page size within bounds. */
export function boundedQuery<Sort extends string>(query: ListQuery<Sort>): ListQuery<Sort> {
  return {
    ...query,
    search: query.search.trim(),
    page: Math.max(1, Math.floor(query.page)),
    pageSize: Math.min(MAX_PAGE_SIZE, Math.max(1, Math.floor(query.pageSize))),
  };
}

/** One page for a table. A page beyond the last shows the last page instead of an empty table. */
export async function listPage<Entity, Sort extends string>(
  list: (query: ListQuery<Sort>) => Promise<Page<Entity>>,
  query: ListQuery<Sort>,
): Promise<Page<Entity>> {
  let page = await list(query);
  const last = lastPage(page.total, query.pageSize);
  if (page.items.length === 0 && page.total > 0 && query.page > last) page = await list({ ...query, page: last });
  return page;
}

/** FHIR `_sort` value: `field` or `-field`, with our sort field names mapped to FHIR search parameters. */
export function toSortParam<Sort extends string>(sort: ListQuery<Sort>["sort"], map: Record<string, string>): string | undefined {
  if (!sort) return undefined;
  const element = map[sort.field];
  return element ? (sort.desc ? `-${element}` : element) : undefined;
}

/** A FHIR search parameter as the gateway takes it (`name:contains` = the name parameter with the contains modifier). */
export interface SearchParam {
  name: string;
  value: string;
}

/** The list page size for a "pick one" search: bounded so a typed letter cannot ask for everything. */
export const clampLimit = (limit: number, max = 50) => Math.min(Math.max(Math.floor(limit), 1), max);

/** One record for the quick-view drawer: the entity our forms use, and the FHIR JSON of the record as the gateway returned it. */
export interface ResourceView<Entity> {
  entity: Entity;
  /** The FHIR resource (`resourceType`, `id`, `meta` and the elements this app reads), without empty values. */
  fhir: Record<string, unknown>;
}

/** A service that can also give a record for the quick-view drawer, from one read of the gateway. */
export interface ViewableResource<Entity> {
  view(actor: Actor, id: string): Promise<ResourceView<Entity>>;
}

/**
 * A service that can also create a record from a FHIR R4 resource as it is (the "create from pasted FHIR JSON"
 * screens). The resource is already checked to be of the right type and to have no `id` or `meta`; the FHIR server
 * still validates the content. Left off a resource whose creation has to go through checks of its own
 * (a DocumentReference must point at a file this app verified, so it is created by the upload only).
 */
export interface FhirJsonCreatable<Entity> {
  createFromFhir(actor: Actor, resource: Record<string, unknown>): Promise<Entity>;
}
