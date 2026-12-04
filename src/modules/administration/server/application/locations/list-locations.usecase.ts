import type { Actor } from "@/modules/shared/entities/auth/actor";
import type { Location } from "../../../entities/location";
import type { ListLocationsQuery, LocationsService } from "../../domain/locations.service";
import type { Page } from "../../domain/organizations.service";
import { MAX_PAGE_SIZE } from "../organizations/list-organizations.usecase";

/** Lists locations; the search text is trimmed and the page and page size are kept within bounds. */
export const listLocationsUseCase =
  (service: LocationsService) =>
  (actor: Actor, query: ListLocationsQuery): Promise<Page<Location>> =>
    service.list(actor, {
      ...query,
      search: query.search.trim(),
      page: Math.max(1, Math.floor(query.page)),
      pageSize: Math.min(MAX_PAGE_SIZE, Math.max(1, Math.floor(query.pageSize))),
    });

export type ListLocations = ReturnType<typeof listLocationsUseCase>;
