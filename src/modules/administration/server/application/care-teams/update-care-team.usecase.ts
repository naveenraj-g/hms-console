import type { Actor } from "@/modules/shared/entities/auth/actor";
import type { CareTeam } from "../../../entities/care-team";
import type { CareTeamCommand, CareTeamsService } from "../../domain/care-teams.service";
import { normaliseCareTeam } from "./normalise-care-team";

/** Updates an existing care team by id. */
export const updateCareTeamUseCase =
  (service: CareTeamsService) =>
  (actor: Actor, id: string, command: CareTeamCommand): Promise<CareTeam> =>
    service.update(actor, id, normaliseCareTeam(command));

export type UpdateCareTeam = ReturnType<typeof updateCareTeamUseCase>;
