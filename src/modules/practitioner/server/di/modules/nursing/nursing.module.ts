import type { TypedContainer } from "@evyweb/ioctopus";
import { getStayMedicinesUseCase, getStayNursingUseCase, viewStayRoundUseCase } from "../../../application/nursing";
import { StayNursingGraphqlService } from "../../../infrastructure/nursing";
import type { PractitionerRegistry } from "../../types";

export function registerNursingModule(container: TypedContainer<PractitionerRegistry>) {
  container.bind("StayNursingService").toClass(StayNursingGraphqlService, ["GraphQLClient"]);
  container.bind("GetStayNursing").toHigherOrderFunction(getStayNursingUseCase, ["StayNursingService"]);
  container.bind("ViewStayRound").toHigherOrderFunction(viewStayRoundUseCase, ["StayNursingService"]);
  container.bind("GetStayMedicines").toHigherOrderFunction(getStayMedicinesUseCase, ["StayNursingService"]);
}
