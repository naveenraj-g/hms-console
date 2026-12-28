import type { Actor } from "@/modules/shared/entities/auth/actor";
import type { CareTeam } from "../../../entities/care-team";
import type { CareTeamsService } from "../../domain/care-teams.service";

/** Loads one care team by id for editing. */
export const getCareTeamUseCase =
  (service: CareTeamsService) =>
  (actor: Actor, id: string): Promise<CareTeam> =>
    service.get(actor, id);

export type GetCareTeam = ReturnType<typeof getCareTeamUseCase>;
