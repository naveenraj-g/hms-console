import type { TypedContainer } from "@evyweb/ioctopus";
import { getVitalsUseCase, saveVitalsUseCase, viewReadingUseCase } from "../../../application/vitals";
import { VitalsGraphqlService } from "../../../infrastructure/vitals";
import type { NurseRegistry } from "../../types";

export function registerVitalsModule(container: TypedContainer<NurseRegistry>) {
  container.bind("VitalsService").toClass(VitalsGraphqlService, ["GraphQLClient"]);
  container.bind("GetVitals").toHigherOrderFunction(getVitalsUseCase, ["VitalsService"]);
  container.bind("SaveVitals").toHigherOrderFunction(saveVitalsUseCase, ["VitalsService"]);
  container.bind("ViewReading").toHigherOrderFunction(viewReadingUseCase, ["VitalsService"]);
}
