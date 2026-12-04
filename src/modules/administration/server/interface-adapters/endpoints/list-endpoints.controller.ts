import "server-only";

import { getActor } from "@/modules/shared/server/auth/actor";
import { listPage, toListQuery } from "@/modules/shared/server/fhir/resource-service";
import type { TableQuery } from "@/modules/shared/entities/table/search-params";
import { endpointsQueryConfig, type EndpointRow } from "../../../entities/endpoint";
import type { EndpointSortField } from "../../domain/endpoints.service";
import { administration } from "../../di/administration.container";
import { toEndpointRow } from "./endpoint.presenter";

export interface EndpointsPage {
  rows: EndpointRow[];
  /** Endpoints matching the query, across all pages. */
  rowCount: number;
}

/** Entry point for a page: one page of endpoints, already filtered and sorted by the FHIR server. */
export async function listEndpointsController(query: TableQuery): Promise<EndpointsPage> {
  const actor = await getActor();
  const list = administration("ListEndpoints");
  const page = await listPage((q) => list(actor, q), toListQuery<EndpointSortField>(query, endpointsQueryConfig));
  return { rows: page.items.map(toEndpointRow), rowCount: page.total };
}
