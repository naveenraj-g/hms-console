import "server-only";

import { getActor } from "@/modules/shared/server/auth/actor";
import type { TableQuery } from "@/modules/shared/entities/table/search-params";
import { lastPage } from "@/modules/shared/entities/table/search-params";
import type { DeviceDefinitionRow } from "../../../entities/device-definition";
import type {
  DeviceDefinitionSortField,
  ListDeviceDefinitionsQuery,
} from "../../domain/device-definitions.service";
import { administration } from "../../di";
import { toDeviceDefinitionRow } from "./device-definition.presenter";

export interface DeviceDefinitionsPage {
  rows: DeviceDefinitionRow[];
  /** Device definitions matching the query, across all pages. */
  rowCount: number;
}

const SORT_FIELDS: readonly DeviceDefinitionSortField[] = ["lastUpdated"];

function toDomainQuery(query: TableQuery): ListDeviceDefinitionsQuery {
  const first = query.sort[0];
  return {
    search: query.q,
    page: query.page,
    pageSize: query.pageSize,
    sort:
      first && SORT_FIELDS.includes(first.id as DeviceDefinitionSortField)
        ? { field: first.id as DeviceDefinitionSortField, desc: first.desc }
        : undefined,
  };
}

/** Entry point for a page: one page of device definitions. */
export async function listDeviceDefinitionsController(query: TableQuery): Promise<DeviceDefinitionsPage> {
  const actor = await getActor();
  const list = administration("ListDeviceDefinitions");
  const domainQuery = toDomainQuery(query);

  let page = await list(actor, domainQuery);
  const last = lastPage(page.total, query.pageSize);
  if (page.items.length === 0 && page.total > 0 && query.page > last) {
    page = await list(actor, { ...domainQuery, page: last });
  }
  return { rows: page.items.map(toDeviceDefinitionRow), rowCount: page.total };
}
