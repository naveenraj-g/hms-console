import "server-only";

import { getActor } from "@/modules/shared/server/auth/actor";
import type { TableQuery } from "@/modules/shared/entities/table/search-params";
import { lastPage } from "@/modules/shared/entities/table/search-params";
import type { SpecimenDefinitionRow } from "../../../entities/specimen-definition";
import type {
  ListSpecimenDefinitionsQuery,
  SpecimenDefinitionSortField,
} from "../../domain/specimen-definitions.service";
import { administration } from "../../di";
import { toSpecimenDefinitionRow } from "./specimen-definition.presenter";

export interface SpecimenDefinitionsPage {
  rows: SpecimenDefinitionRow[];
  /** Specimen definitions matching the query, across all pages. */
  rowCount: number;
}

const SORT_FIELDS: readonly SpecimenDefinitionSortField[] = ["lastUpdated"];

function toDomainQuery(query: TableQuery): ListSpecimenDefinitionsQuery {
  const first = query.sort[0];
  return {
    search: query.q,
    page: query.page,
    pageSize: query.pageSize,
    sort:
      first && SORT_FIELDS.includes(first.id as SpecimenDefinitionSortField)
        ? { field: first.id as SpecimenDefinitionSortField, desc: first.desc }
        : undefined,
  };
}

/** Entry point for a page: one page of specimen definitions. */
export async function listSpecimenDefinitionsController(query: TableQuery): Promise<SpecimenDefinitionsPage> {
  const actor = await getActor();
  const list = administration("ListSpecimenDefinitions");
  const domainQuery = toDomainQuery(query);

  let page = await list(actor, domainQuery);
  const last = lastPage(page.total, query.pageSize);
  if (page.items.length === 0 && page.total > 0 && query.page > last) {
    page = await list(actor, { ...domainQuery, page: last });
  }
  return { rows: page.items.map(toSpecimenDefinitionRow), rowCount: page.total };
}

