import type { Actor } from "@/modules/shared/entities/auth/actor";
import type { CareTeam } from "../../../entities/care-team";
import type { CareTeamCommand, CareTeamsService } from "../../domain/care-teams.service";
import { normaliseCareTeam } from "./normalise-care-team";

/** Creates a care team from the form command. */
export const createCareTeamUseCase =
  (service: CareTeamsService) =>
  (actor: Actor, command: CareTeamCommand): Promise<CareTeam> =>
    service.create(actor, normaliseCareTeam(command));

export type CreateCareTeam = ReturnType<typeof createCareTeamUseCase>;
