import type { TypedContainer } from "@evyweb/ioctopus";
import { getVisitLifestyleUseCase, viewVisitEntryUseCase } from "../../../application/lifestyle";
import { VisitLifestyleGraphqlService } from "../../../infrastructure/lifestyle";
import type { PractitionerRegistry } from "../../types";

export function registerLifestyleModule(container: TypedContainer<PractitionerRegistry>) {
  container.bind("VisitLifestyleService").toClass(VisitLifestyleGraphqlService, ["GraphQLClient"]);
  container.bind("GetVisitLifestyle").toHigherOrderFunction(getVisitLifestyleUseCase, ["VisitLifestyleService"]);
  container.bind("ViewVisitEntry").toHigherOrderFunction(viewVisitEntryUseCase, ["VisitLifestyleService"]);
}
