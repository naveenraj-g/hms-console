import type { Actor } from "@/modules/shared/entities/auth/actor";
import type { ResourceView } from "@/modules/shared/server/fhir/resource-service";
import type { CareTeam } from "../../../entities/care-team";
import type { CareTeamsService } from "../../domain/care-teams.service";

/** Fetches one care team and its raw FHIR JSON for quick view. */
export const viewCareTeamUseCase =
  (service: CareTeamsService) =>
  (actor: Actor, id: string): Promise<ResourceView<CareTeam>> =>
    service.view(actor, id);

export type ViewCareTeam = ReturnType<typeof viewCareTeamUseCase>;
