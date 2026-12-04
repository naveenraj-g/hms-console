import "server-only";

import { getActor } from "@/modules/shared/server/auth/actor";
import type { TableQuery } from "@/modules/shared/entities/table/search-params";
import { lastPage } from "@/modules/shared/entities/table/search-params";
import type { OrganizationRow } from "../../../entities/organization";
import type { ListOrganizationsQuery, OrganizationSortField } from "../../domain/organizations.service";
import { administration } from "../../di/administration.container";
import { toOrganizationRow } from "./organization.presenter";

export interface OrganizationsPage {
  rows: OrganizationRow[];
  /** Organizations matching the query, across all pages. */
  rowCount: number;
}

const SORT_FIELDS: readonly OrganizationSortField[] = ["name", "lastUpdated"];

/** URL table query (already validated by `parseTableQuery`) to the domain query. */
function toDomainQuery(query: TableQuery): ListOrganizationsQuery {
  const first = query.sort[0];
  const active = query.filters.active ?? [];
  return {
    search: query.q,
    // Both values ticked is the same as no filter.
    active: active.length === 1 ? active[0] === "true" : undefined,
    page: query.page,
    pageSize: query.pageSize,
    sort: first && SORT_FIELDS.includes(first.id as OrganizationSortField) ? { field: first.id as OrganizationSortField, desc: first.desc } : undefined,
  };
}

/**
 * Entry point for a page: one page of organizations for the table. A page number beyond the last
 * (a stale URL, or rows deleted meanwhile) shows the last page instead of an empty table.
 */
export async function listOrganizationsController(query: TableQuery): Promise<OrganizationsPage> {
  const actor = await getActor();
  const list = administration("ListOrganizations");
  const domainQuery = toDomainQuery(query);

  let page = await list(actor, domainQuery);
  const last = lastPage(page.total, query.pageSize);
  if (page.items.length === 0 && page.total > 0 && query.page > last) {
    page = await list(actor, { ...domainQuery, page: last });
  }
  return { rows: page.items.map(toOrganizationRow), rowCount: page.total };
}
