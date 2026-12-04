import "server-only";

import { getActor } from "@/modules/shared/server/auth/actor";
import type { TableQuery } from "@/modules/shared/entities/table/search-params";
import { lastPage } from "@/modules/shared/entities/table/search-params";
import type { HealthcareServiceRow } from "../../../entities/healthcare-service";
import type { HealthcareServiceSortField, ListHealthcareServicesQuery } from "../../domain/healthcare-services.service";
import { administration } from "../../di/administration.container";
import { toHealthcareServiceRow } from "./healthcare-service.presenter";

export interface HealthcareServicesPage {
  rows: HealthcareServiceRow[];
  /** Services matching the query, across all pages. */
  rowCount: number;
}

const SORT_FIELDS: readonly HealthcareServiceSortField[] = ["name", "lastUpdated"];

/** URL table query (already validated by `parseTableQuery`) to the domain query. Unknown filter values are dropped. */
function toDomainQuery(query: TableQuery): ListHealthcareServicesQuery {
  const first = query.sort[0];
  return {
    search: query.q,
    active: (query.filters.active ?? []).filter((value) => value === "true" || value === "false").map((value) => value === "true"),
    page: query.page,
    pageSize: query.pageSize,
    sort: first && SORT_FIELDS.includes(first.id as HealthcareServiceSortField) ? { field: first.id as HealthcareServiceSortField, desc: first.desc } : undefined,
  };
}

/** Entry point for a page: one page of services. A page beyond the last shows the last page instead of an empty table. */
export async function listHealthcareServicesController(query: TableQuery): Promise<HealthcareServicesPage> {
  const actor = await getActor();
  const list = administration("ListHealthcareServices");
  const domainQuery = toDomainQuery(query);

  let page = await list(actor, domainQuery);
  const last = lastPage(page.total, query.pageSize);
  if (page.items.length === 0 && page.total > 0 && query.page > last) {
    page = await list(actor, { ...domainQuery, page: last });
  }
  return { rows: page.items.map(toHealthcareServiceRow), rowCount: page.total };
}
