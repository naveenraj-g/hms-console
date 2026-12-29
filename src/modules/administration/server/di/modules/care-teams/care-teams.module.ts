import type { TypedContainer } from "@evyweb/ioctopus";
import {
  createCareTeamFromJsonUseCase,
  createCareTeamUseCase,
  deleteCareTeamUseCase,
  getCareTeamUseCase,
  listCareTeamsUseCase,
  searchCareTeamOptionsUseCase,
  updateCareTeamUseCase,
  viewCareTeamUseCase,
} from "../../../application/care-teams";
import { CareTeamsGraphqlService } from "../../../infrastructure/care-teams";
import type { AdministrationRegistry } from "../../types";

/** Care teams: the service (built on the gateway client), then each use case. */
export function registerCareTeamsModule(container: TypedContainer<AdministrationRegistry>) {
  container.bind("CareTeamsService").toClass(CareTeamsGraphqlService, ["GraphQLClient"]);
  container.bind("ListCareTeams").toHigherOrderFunction(listCareTeamsUseCase, ["CareTeamsService"]);
  container.bind("SearchCareTeamOptions").toHigherOrderFunction(searchCareTeamOptionsUseCase, ["CareTeamsService"]);
  container.bind("GetCareTeam").toHigherOrderFunction(getCareTeamUseCase, ["CareTeamsService"]);
  container.bind("ViewCareTeam").toHigherOrderFunction(viewCareTeamUseCase, ["CareTeamsService"]);
  container.bind("CreateCareTeam").toHigherOrderFunction(createCareTeamUseCase, ["CareTeamsService"]);
  container
    .bind("CreateCareTeamFromJson")
    .toHigherOrderFunction(createCareTeamFromJsonUseCase, ["CareTeamsService"]);
  container.bind("UpdateCareTeam").toHigherOrderFunction(updateCareTeamUseCase, ["CareTeamsService"]);
  container.bind("DeleteCareTeam").toHigherOrderFunction(deleteCareTeamUseCase, ["CareTeamsService"]);
}
