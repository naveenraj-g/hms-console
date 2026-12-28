import type { Actor } from "@/modules/shared/entities/auth/actor";
import type { CareTeamsService } from "../../domain/care-teams.service";

/** Deletes a care team by id. */
export const deleteCareTeamUseCase =
  (service: CareTeamsService) =>
  (actor: Actor, id: string): Promise<void> =>
    service.delete(actor, id);

export type DeleteCareTeam = ReturnType<typeof deleteCareTeamUseCase>;
