import type { Actor } from "@/modules/shared/entities/auth/actor";
import { boundedQuery, type ListQuery, type Page } from "@/modules/shared/server/fhir/resource-service";
import type { Endpoint } from "../../../entities/endpoint";
import type { EndpointsService, EndpointSortField } from "../../domain/endpoints.service";

/** Lists endpoints; the search text is trimmed and the page and page size are kept within bounds. */
export const listEndpointsUseCase =
  (service: EndpointsService) =>
  (actor: Actor, query: ListQuery<EndpointSortField>): Promise<Page<Endpoint>> =>
    service.list(actor, boundedQuery(query));

export type ListEndpoints = ReturnType<typeof listEndpointsUseCase>;
