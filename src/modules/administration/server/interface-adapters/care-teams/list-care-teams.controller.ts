import "server-only";

import { getActor } from "@/modules/shared/server/auth/actor";
import type { TableQuery } from "@/modules/shared/entities/table/search-params";
import { lastPage } from "@/modules/shared/entities/table/search-params";
import { isCareTeamStatus, type CareTeamRow } from "../../../entities/care-team";
import type { CareTeamSortField, ListCareTeamsQuery } from "../../domain/care-teams.service";
import { administration } from "../../di";
import { toCareTeamRow } from "./care-team.presenter";

export interface CareTeamsPage {
  rows: CareTeamRow[];
  /** Care teams matching the query, across all pages. */
  rowCount: number;
}

const SORT_FIELDS: readonly CareTeamSortField[] = ["lastUpdated"];

function toDomainQuery(query: TableQuery): ListCareTeamsQuery {
  const first = query.sort[0];
  return {
    search: query.q,
    statuses: (query.filters.status ?? []).filter(isCareTeamStatus),
    page: query.page,
    pageSize: query.pageSize,
    sort:
      first && SORT_FIELDS.includes(first.id as CareTeamSortField)
        ? { field: first.id as CareTeamSortField, desc: first.desc }
        : undefined,
  };
}

/** Entry point for a page: one page of care teams. */
export async function listCareTeamsController(query: TableQuery): Promise<CareTeamsPage> {
  const actor = await getActor();
  const list = administration("ListCareTeams");
  const domainQuery = toDomainQuery(query);

  let page = await list(actor, domainQuery);
  const last = lastPage(page.total, query.pageSize);
  if (page.items.length === 0 && page.total > 0 && query.page > last) {
    page = await list(actor, { ...domainQuery, page: last });
  }
  return { rows: page.items.map(toCareTeamRow), rowCount: page.total };
}
