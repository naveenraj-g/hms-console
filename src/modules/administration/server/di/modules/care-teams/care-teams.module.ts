import type { TypedContainer } from "@evyweb/ioctopus";
import { listCareTeamsUseCase, viewCareTeamUseCase } from "../../../application/care-teams";
import { CareTeamsGraphqlService } from "../../../infrastructure/care-teams";
import type { AdministrationRegistry } from "../../types";

/** Care teams: the service (built on the gateway client), then each use case. */
export function registerCareTeamsModule(container: TypedContainer<AdministrationRegistry>) {
  container.bind("CareTeamsService").toClass(CareTeamsGraphqlService, ["GraphQLClient"]);
  container.bind("ListCareTeams").toHigherOrderFunction(listCareTeamsUseCase, ["CareTeamsService"]);
  container.bind("ViewCareTeam").toHigherOrderFunction(viewCareTeamUseCase, ["CareTeamsService"]);
}
