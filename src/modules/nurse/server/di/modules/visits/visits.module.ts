import type { TypedContainer } from "@evyweb/ioctopus";
import { getVisitUseCase, listTodaysVisitsUseCase } from "../../../application/visits";
import { VisitsGraphqlService } from "../../../infrastructure/visits";
import type { NurseRegistry } from "../../types";

export function registerVisitsModule(container: TypedContainer<NurseRegistry>) {
  container.bind("VisitsService").toClass(VisitsGraphqlService, ["GraphQLClient"]);
  container.bind("ListTodaysVisits").toHigherOrderFunction(listTodaysVisitsUseCase, ["VisitsService"]);
  container.bind("GetVisit").toHigherOrderFunction(getVisitUseCase, ["VisitsService"]);
}
