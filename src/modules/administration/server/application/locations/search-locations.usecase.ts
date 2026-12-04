import type { Actor } from "@/modules/shared/entities/auth/actor";
import type { LocationOption, LocationsService } from "../../domain/locations.service";

/** The first locations whose name contains the typed text, for the "part of" picker. */
export const searchLocationOptionsUseCase =
  (service: LocationsService) =>
  async (actor: Actor, text: string, limit = 20): Promise<LocationOption[]> => {
    const page = await service.list(actor, {
      search: text.trim().slice(0, 80),
      statuses: [],
      page: 1,
      pageSize: Math.min(Math.max(limit, 1), 50),
      sort: { field: "name", desc: false },
    });
    return page.items.map((location) => ({ reference: `Location/${location.id}`, name: location.name }));
  };

export type SearchLocationOptions = ReturnType<typeof searchLocationOptionsUseCase>;
