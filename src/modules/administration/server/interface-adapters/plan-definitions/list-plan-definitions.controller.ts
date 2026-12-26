import "server-only";

import { getActor } from "@/modules/shared/server/auth/actor";
import type { TableQuery } from "@/modules/shared/entities/table/search-params";
import { lastPage } from "@/modules/shared/entities/table/search-params";
import {
  PLAN_STATUSES,
  type PlanDefinitionRow,
  type PlanDefinitionStatus,
} from "../../../entities/plan-definition";
import type {
  ListPlanDefinitionsQuery,
  PlanDefinitionSortField,
} from "../../domain/plan-definitions.service";
import { administration } from "../../di";
import { toPlanDefinitionRow } from "./plan-definition.presenter";

export interface PlanDefinitionsPage {
  rows: PlanDefinitionRow[];
  /** Plan definitions matching the query, across all pages. */
  rowCount: number;
}

const SORT_FIELDS: readonly PlanDefinitionSortField[] = ["title", "name", "lastUpdated"];
const isStatus = (value: string): value is PlanDefinitionStatus =>
  (PLAN_STATUSES as readonly string[]).includes(value);

function toDomainQuery(query: TableQuery): ListPlanDefinitionsQuery {
  const first = query.sort[0];
  return {
    search: query.q,
    statuses: (query.filters.status ?? []).filter(isStatus),
    page: query.page,
    pageSize: query.pageSize,
    sort:
      first && SORT_FIELDS.includes(first.id as PlanDefinitionSortField)
        ? { field: first.id as PlanDefinitionSortField, desc: first.desc }
        : undefined,
  };
}

/** Entry point for a page: one page of plan definitions. */
export async function listPlanDefinitionsController(query: TableQuery): Promise<PlanDefinitionsPage> {
  const actor = await getActor();
  const list = administration("ListPlanDefinitions");
  const domainQuery = toDomainQuery(query);

  let page = await list(actor, domainQuery);
  const last = lastPage(page.total, query.pageSize);
  if (page.items.length === 0 && page.total > 0 && query.page > last) {
    page = await list(actor, { ...domainQuery, page: last });
  }
  return { rows: page.items.map(toPlanDefinitionRow), rowCount: page.total };
}
