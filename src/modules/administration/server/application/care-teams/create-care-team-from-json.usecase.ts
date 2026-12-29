import type { Actor } from "@/modules/shared/entities/auth/actor";
import type { CareTeam } from "../../../entities/care-team";
import type { CareTeamsService } from "../../domain/care-teams.service";

/** Creates a care team from a raw FHIR JSON document. */
export const createCareTeamFromJsonUseCase =
  (service: CareTeamsService) =>
  (actor: Actor, fhir: Record<string, unknown>): Promise<CareTeam> =>
    service.createFromJson(actor, fhir);

export type CreateCareTeamFromJson = ReturnType<typeof createCareTeamFromJsonUseCase>;
