import "server-only";

import { getActor } from "@/modules/shared/server/auth/actor";
import type { TableQuery } from "@/modules/shared/entities/table/search-params";
import { lastPage } from "@/modules/shared/entities/table/search-params";
import {
  CHARGE_ITEM_DEFINITION_STATUSES,
  type ChargeItemDefinitionRow,
  type ChargeItemDefinitionStatus,
} from "../../../entities/charge-item-definition";
import type {
  ChargeItemDefinitionSortField,
  ListChargeItemDefinitionsQuery,
} from "../../domain/charge-item-definitions.service";
import { administration } from "../../di";
import { toChargeItemDefinitionRow } from "./charge-item-definition.presenter";

export interface ChargeItemDefinitionsPage {
  rows: ChargeItemDefinitionRow[];
  /** Charge item definitions matching the query, across all pages. */
  rowCount: number;
}

const SORT_FIELDS: readonly ChargeItemDefinitionSortField[] = ["title", "name", "lastUpdated"];
const isStatus = (value: string): value is ChargeItemDefinitionStatus =>
  (CHARGE_ITEM_DEFINITION_STATUSES as readonly string[]).includes(value);

function toDomainQuery(query: TableQuery): ListChargeItemDefinitionsQuery {
  const first = query.sort[0];
  return {
    search: query.q,
    statuses: (query.filters.status ?? []).filter(isStatus),
    page: query.page,
    pageSize: query.pageSize,
    sort:
      first && SORT_FIELDS.includes(first.id as ChargeItemDefinitionSortField)
        ? { field: first.id as ChargeItemDefinitionSortField, desc: first.desc }
        : undefined,
  };
}

/** Entry point for a page: one page of charge item definitions. */
export async function listChargeItemDefinitionsController(query: TableQuery): Promise<ChargeItemDefinitionsPage> {
  const actor = await getActor();
  const list = administration("ListChargeItemDefinitions");
  const domainQuery = toDomainQuery(query);

  let page = await list(actor, domainQuery);
  const last = lastPage(page.total, query.pageSize);
  if (page.items.length === 0 && page.total > 0 && query.page > last) {
    page = await list(actor, { ...domainQuery, page: last });
  }
  return { rows: page.items.map(toChargeItemDefinitionRow), rowCount: page.total };
}
