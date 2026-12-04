import type { Actor } from "@/modules/shared/entities/auth/actor";
import type { OrganizationsService } from "../../domain/organizations.service";

export interface OrganizationOption {
  /** FHIR reference, "Organization/123". */
  reference: string;
  name: string;
}

/**
 * The organizations that may be chosen as a parent, found by name: the first matches, without the record being
 * edited and without anything inside it (a parent inside its own child would make a loop). Only active ones are
 * offered, because an active organization cannot sit inside an inactive one.
 */
export const searchOrganizationParentsUseCase =
  (service: OrganizationsService) =>
  async (actor: Actor, input: { search: string; limit?: number; excludeId?: string }): Promise<OrganizationOption[]> => {
    const limit = Math.min(Math.max(input.limit ?? 20, 1), 50);
    const excluded = new Set<string>();
    if (input.excludeId) {
      excluded.add(input.excludeId);
      for (const id of (await service.descendantIds(actor, input.excludeId)).ids) excluded.add(id);
    }
    const page = await service.list(actor, {
      search: input.search.trim().slice(0, 80),
      active: true,
      // A few extra, so removing the excluded ones still leaves a full list.
      page: 1,
      pageSize: Math.min(limit + excluded.size, 100),
      sort: { field: "name", desc: false },
    });
    return page.items
      .filter((organization) => !excluded.has(organization.id))
      .slice(0, limit)
      .map((organization) => ({ reference: `Organization/${organization.id}`, name: organization.name }));
  };

export type SearchOrganizationParents = ReturnType<typeof searchOrganizationParentsUseCase>;
