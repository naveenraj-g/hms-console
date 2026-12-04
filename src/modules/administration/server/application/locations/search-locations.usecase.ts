import type { Actor } from "@/modules/shared/entities/auth/actor";
import { canContainLocations, isAllowedParentType, physicalTypeCodeOf } from "../../../entities/location";
import type { LocationOption, LocationsService } from "../../domain/locations.service";

/**
 * The locations that may be chosen as a parent, found by name: the first matches, without the record being edited
 * and without anything inside it (that would make a loop), only active ones, never a bed, and, when the kind of
 * place being created is known (`childTypeCode`), only the kinds it may sit inside.
 */
export const searchLocationOptionsUseCase =
  (service: LocationsService) =>
  async (actor: Actor, input: { search: string; limit?: number; excludeId?: string; childTypeCode?: string }): Promise<LocationOption[]> => {
    const limit = Math.min(Math.max(input.limit ?? 20, 1), 50);
    const excluded = new Set<string>();
    if (input.excludeId) {
      excluded.add(input.excludeId);
      for (const id of (await service.descendantIds(actor, input.excludeId)).ids) excluded.add(id);
    }
    const page = await service.list(actor, {
      search: input.search.trim().slice(0, 80),
      statuses: ["active"],
      page: 1,
      // A few extra, so removing the ones that do not fit still leaves a full list.
      pageSize: Math.min(limit * 2 + excluded.size, 100),
      sort: { field: "name", desc: false },
    });
    return page.items
      .map((location) => ({ location, code: physicalTypeCodeOf(location.physicalType) }))
      .filter(({ location, code }) => !excluded.has(location.id) && canContainLocations(code) && (!input.childTypeCode || isAllowedParentType(input.childTypeCode, code)))
      .slice(0, limit)
      .map(({ location, code }) => ({ reference: `Location/${location.id}`, name: location.name, physicalTypeCode: code }));
  };

export type SearchLocationOptions = ReturnType<typeof searchLocationOptionsUseCase>;
