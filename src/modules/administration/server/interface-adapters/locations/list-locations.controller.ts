import "server-only";

import { getActor } from "@/modules/shared/server/auth/actor";
import type { TableQuery } from "@/modules/shared/entities/table/search-params";
import { lastPage } from "@/modules/shared/entities/table/search-params";
import { LOCATION_STATUSES, type LocationRow } from "../../../entities/location";
import type { ListLocationsQuery, LocationSortField } from "../../domain/locations.service";
import { administration } from "../../di/administration.container";
import { toLocationRow } from "./location.presenter";

export interface LocationsPage {
  rows: LocationRow[];
  /** Locations matching the query, across all pages. */
  rowCount: number;
}

const SORT_FIELDS: readonly LocationSortField[] = ["name", "lastUpdated"];

/** URL table query (already validated by `parseTableQuery`) to the domain query. Unknown statuses are dropped. */
function toDomainQuery(query: TableQuery): ListLocationsQuery {
  const first = query.sort[0];
  return {
    search: query.q,
    statuses: (query.filters.status ?? []).filter((status) => (LOCATION_STATUSES as readonly string[]).includes(status)),
    page: query.page,
    pageSize: query.pageSize,
    sort: first && SORT_FIELDS.includes(first.id as LocationSortField) ? { field: first.id as LocationSortField, desc: first.desc } : undefined,
  };
}

/** Entry point for a page: one page of locations. A page beyond the last shows the last page instead of an empty table. */
export async function listLocationsController(query: TableQuery): Promise<LocationsPage> {
  const actor = await getActor();
  const list = administration("ListLocations");
  const domainQuery = toDomainQuery(query);

  let page = await list(actor, domainQuery);
  const last = lastPage(page.total, query.pageSize);
  if (page.items.length === 0 && page.total > 0 && query.page > last) {
    page = await list(actor, { ...domainQuery, page: last });
  }
  return { rows: page.items.map(toLocationRow), rowCount: page.total };
}
