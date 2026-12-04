import type { Actor } from "@/modules/shared/entities/auth/actor";
import { clampLimit } from "@/modules/shared/server/fhir/resource-service";
import type { PractitionersService } from "../../domain/practitioners.service";
import { toPractitionerOption, type PractitionerOption } from "../../interface-adapters/practitioners/practitioner.option";

/** The first practitioners matching the typed text, as links for a "pick one" field. */
export const searchPractitionerOptionsUseCase =
  (service: PractitionersService) =>
  async (actor: Actor, text: string, limit = 20): Promise<PractitionerOption[]> => {
    const page = await service.list(actor, {
      search: text.trim().slice(0, 80),
      filters: {},
      page: 1,
      pageSize: clampLimit(limit),
      sort: { field: "name", desc: false },
    });
    return page.items.map(toPractitionerOption);
  };

export type SearchPractitionerOptions = ReturnType<typeof searchPractitionerOptionsUseCase>;
