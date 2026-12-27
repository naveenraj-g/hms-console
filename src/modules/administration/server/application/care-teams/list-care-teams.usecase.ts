import type { Actor } from "@/modules/shared/entities/auth/actor";
import type { CareTeam } from "../../../entities/care-team";
import type { CareTeamsService, ListCareTeamsQuery } from "../../domain/care-teams.service";
import type { Page } from "../../domain/organizations.service";

/** Lists care teams (one page, matching the query). */
export const listCareTeamsUseCase =
  (service: CareTeamsService) =>
  (actor: Actor, query: ListCareTeamsQuery): Promise<Page<CareTeam>> =>
    service.list(actor, query);

export type ListCareTeams = ReturnType<typeof listCareTeamsUseCase>;
