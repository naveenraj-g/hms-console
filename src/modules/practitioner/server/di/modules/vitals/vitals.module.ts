import type { TypedContainer } from "@evyweb/ioctopus";
import { getVisitVitalsUseCase, viewVisitReadingUseCase } from "../../../application/vitals";
import { VisitVitalsGraphqlService } from "../../../infrastructure/vitals";
import type { PractitionerRegistry } from "../../types";

export function registerVitalsModule(container: TypedContainer<PractitionerRegistry>) {
  container.bind("VisitVitalsService").toClass(VisitVitalsGraphqlService, ["GraphQLClient"]);
  container.bind("GetVisitVitals").toHigherOrderFunction(getVisitVitalsUseCase, ["VisitVitalsService"]);
  container.bind("ViewVisitReading").toHigherOrderFunction(viewVisitReadingUseCase, ["VisitVitalsService"]);
}
