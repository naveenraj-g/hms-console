import type { Actor } from "@/modules/shared/entities/auth/actor";
import type { EndpointOption, EndpointsService } from "../../domain/endpoints.service";

/** The first endpoints matching the typed text, for the picker. The text is trimmed and the number capped. */
export const searchEndpointsUseCase =
  (service: EndpointsService) =>
  (actor: Actor, text: string, limit = 20): Promise<EndpointOption[]> =>
    service.search(actor, text.trim().slice(0, 80), Math.min(Math.max(limit, 1), 50));

export type SearchEndpoints = ReturnType<typeof searchEndpointsUseCase>;
