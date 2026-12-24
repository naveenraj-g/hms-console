import "server-only";

import { getActor } from "@/modules/shared/server/auth/actor";
import type { TableQuery } from "@/modules/shared/entities/table/search-params";
import { lastPage } from "@/modules/shared/entities/table/search-params";
import {
  OBSERVATION_DATA_TYPES,
  type ObservationDataType,
  type ObservationDefinitionRow,
} from "../../../entities/observation-definition";
import type {
  ListObservationDefinitionsQuery,
  ObservationDefinitionSortField,
} from "../../domain/observation-definitions.service";
import { administration } from "../../di";
import { toObservationDefinitionRow } from "./observation-definition.presenter";

export interface ObservationDefinitionsPage {
  rows: ObservationDefinitionRow[];
  /** Observation definitions matching the query, across all pages. */
  rowCount: number;
}

const SORT_FIELDS: readonly ObservationDefinitionSortField[] = ["lastUpdated"];
const isDataType = (value: string): value is ObservationDataType =>
  (OBSERVATION_DATA_TYPES as readonly string[]).includes(value);

/** URL table query (already validated by `parseTableQuery`) to the domain query. */
function toDomainQuery(query: TableQuery): ListObservationDefinitionsQuery {
  const first = query.sort[0];
  return {
    search: query.q,
    dataTypes: (query.filters.dataType ?? []).filter(isDataType),
    page: query.page,
    pageSize: query.pageSize,
    sort:
      first && SORT_FIELDS.includes(first.id as ObservationDefinitionSortField)
        ? { field: first.id as ObservationDefinitionSortField, desc: first.desc }
        : undefined,
  };
}

/** Entry point for a page: one page of observation definitions. */
export async function listObservationDefinitionsController(query: TableQuery): Promise<ObservationDefinitionsPage> {
  const actor = await getActor();
  const list = administration("ListObservationDefinitions");
  const domainQuery = toDomainQuery(query);

  let page = await list(actor, domainQuery);
  const last = lastPage(page.total, query.pageSize);
  if (page.items.length === 0 && page.total > 0 && query.page > last) {
    page = await list(actor, { ...domainQuery, page: last });
  }
  return { rows: page.items.map(toObservationDefinitionRow), rowCount: page.total };
}
