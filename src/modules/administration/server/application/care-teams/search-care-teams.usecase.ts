import type { Actor } from "@/modules/shared/entities/auth/actor";
import { clampLimit } from "@/modules/shared/server/fhir/resource-service";
import type { CareTeamsService } from "../../domain/care-teams.service";
import { toCareTeamOption, type CareTeamOption } from "../../interface-adapters/care-teams/care-team.option";

/** The first care teams matching the typed text, as links for a "pick one" field. */
export const searchCareTeamOptionsUseCase =
  (service: CareTeamsService) =>
  async (actor: Actor, text: string, limit = 20): Promise<CareTeamOption[]> => {
    const page = await service.list(actor, {
      search: text.trim().slice(0, 80),
      statuses: [],
      page: 1,
      pageSize: clampLimit(limit),
    });
    return page.items.map(toCareTeamOption);
  };

export type SearchCareTeamOptions = ReturnType<typeof searchCareTeamOptionsUseCase>;
