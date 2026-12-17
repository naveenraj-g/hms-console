import type { TypedContainer } from "@evyweb/ioctopus";
import { getMeUseCase, getMyVisitUseCase, listMyVisitsUseCase } from "../../../application/visits";
import { VisitsGraphqlService } from "../../../infrastructure/visits";
import type { PractitionerRegistry } from "../../types";

export function registerVisitsModule(container: TypedContainer<PractitionerRegistry>) {
  container.bind("VisitsService").toClass(VisitsGraphqlService, ["GraphQLClient"]);
  container.bind("GetMe").toHigherOrderFunction(getMeUseCase, ["VisitsService"]);
  container.bind("ListMyVisits").toHigherOrderFunction(listMyVisitsUseCase, ["VisitsService"]);
  container.bind("GetMyVisit").toHigherOrderFunction(getMyVisitUseCase, ["VisitsService"]);
}
