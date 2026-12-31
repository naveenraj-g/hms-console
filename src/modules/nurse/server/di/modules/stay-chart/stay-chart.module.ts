import type { TypedContainer } from "@evyweb/ioctopus";
import { getStayChartUseCase, getStayUseCase, listWardUseCase, saveRoundUseCase, viewRoundUseCase } from "../../../application/stay-chart";
import { StayChartGraphqlService } from "../../../infrastructure/stay-chart";
import type { NurseRegistry } from "../../types";

export function registerStayChartModule(container: TypedContainer<NurseRegistry>) {
  container.bind("StayChartService").toClass(StayChartGraphqlService, ["GraphQLClient"]);
  container.bind("ListWard").toHigherOrderFunction(listWardUseCase, ["StayChartService"]);
  container.bind("GetStay").toHigherOrderFunction(getStayUseCase, ["StayChartService"]);
  container.bind("GetStayChart").toHigherOrderFunction(getStayChartUseCase, ["StayChartService"]);
  container.bind("ViewRound").toHigherOrderFunction(viewRoundUseCase, ["StayChartService"]);
  container.bind("SaveRound").toHigherOrderFunction(saveRoundUseCase, ["StayChartService"]);
}
