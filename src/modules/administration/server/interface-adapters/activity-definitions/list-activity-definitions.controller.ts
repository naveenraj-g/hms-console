import "server-only";

import { getActor } from "@/modules/shared/server/auth/actor";
import type { TableQuery } from "@/modules/shared/entities/table/search-params";
import { lastPage } from "@/modules/shared/entities/table/search-params";
import {
  ACTIVITY_STATUSES,
  type ActivityDefinitionRow,
  type ActivityStatus,
} from "../../../entities/activity-definition";
import type {
  ActivityDefinitionSortField,
  ListActivityDefinitionsQuery,
} from "../../domain/activity-definitions.service";
import { administration } from "../../di";
import { toActivityDefinitionRow } from "./activity-definition.presenter";

export interface ActivityDefinitionsPage {
  rows: ActivityDefinitionRow[];
  /** Activity definitions matching the query, across all pages. */
  rowCount: number;
}

const SORT_FIELDS: readonly ActivityDefinitionSortField[] = ["title", "name", "lastUpdated"];
const isStatus = (value: string): value is ActivityStatus =>
  (ACTIVITY_STATUSES as readonly string[]).includes(value);

function toDomainQuery(query: TableQuery): ListActivityDefinitionsQuery {
  const first = query.sort[0];
  return {
    search: query.q,
    statuses: (query.filters.status ?? []).filter(isStatus),
    page: query.page,
    pageSize: query.pageSize,
    sort:
      first && SORT_FIELDS.includes(first.id as ActivityDefinitionSortField)
        ? { field: first.id as ActivityDefinitionSortField, desc: first.desc }
        : undefined,
  };
}

/** Entry point for a page: one page of activity definitions. */
export async function listActivityDefinitionsController(query: TableQuery): Promise<ActivityDefinitionsPage> {
  const actor = await getActor();
  const list = administration("ListActivityDefinitions");
  const domainQuery = toDomainQuery(query);

  let page = await list(actor, domainQuery);
  const last = lastPage(page.total, query.pageSize);
  if (page.items.length === 0 && page.total > 0 && query.page > last) {
    page = await list(actor, { ...domainQuery, page: last });
  }
  return { rows: page.items.map(toActivityDefinitionRow), rowCount: page.total };
}
