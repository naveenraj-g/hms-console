import type { Actor } from "@/modules/shared/entities/auth/actor";
import { clampLimit } from "@/modules/shared/server/fhir/resource-service";
import type { EndpointsService } from "../../domain/endpoints.service";
import { toEndpointOption, type EndpointOption } from "../../interface-adapters/endpoints/endpoint.option";

/** The first endpoints matching the typed text, as links for a "pick one" field. */
export const searchEndpointOptionsUseCase =
  (service: EndpointsService) =>
  async (actor: Actor, text: string, limit = 20): Promise<EndpointOption[]> => {
    const page = await service.list(actor, {
      search: text.trim().slice(0, 80),
      filters: {},
      page: 1,
      pageSize: clampLimit(limit),
      sort: { field: "name", desc: false },
    });
    return page.items.map(toEndpointOption);
  };

export type SearchEndpointOptions = ReturnType<typeof searchEndpointOptionsUseCase>;
