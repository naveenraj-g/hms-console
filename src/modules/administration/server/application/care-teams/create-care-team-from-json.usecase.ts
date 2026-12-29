import type { Actor } from "@/modules/shared/entities/auth/actor";
import { parseFhirResourceJson } from "@/modules/shared/server/fhir/json-import";
import type { CareTeam } from "../../../entities/care-team";
import type { CareTeamsService } from "../../domain/care-teams.service";

/** Parses pasted FHIR JSON as a CareTeam and creates it on the server. */
export const createCareTeamFromJsonUseCase =
  (service: CareTeamsService) =>
  (actor: Actor, json: string): Promise<CareTeam> =>
    service.createFromFhir(actor, parseFhirResourceJson(json, "CareTeam"));

export type CreateCareTeamFromJson = ReturnType<typeof createCareTeamFromJsonUseCase>;
