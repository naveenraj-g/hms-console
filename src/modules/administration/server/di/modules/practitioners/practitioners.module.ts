import type { TypedContainer } from "@evyweb/ioctopus";
import {
  listPractitionersUseCase,
  getPractitionerUseCase,
  createPractitionerUseCase,
  updatePractitionerUseCase,
  deletePractitionerUseCase,
  viewPractitionerUseCase,
  searchPractitionerOptionsUseCase,
} from "../../../application/practitioners";
import { PractitionersGraphqlService } from "../../../infrastructure/practitioners";
import type { AdministrationRegistry } from "../../types";

/** Practitioners: the service (built on the gateway client), then each use case with the service it needs. */
export function registerPractitionersModule(container: TypedContainer<AdministrationRegistry>) {
  container.bind("PractitionersService").toClass(PractitionersGraphqlService, ["GraphQLClient"]);
  container.bind("ListPractitioners").toHigherOrderFunction(listPractitionersUseCase, ["PractitionersService"]);
  container.bind("GetPractitioner").toHigherOrderFunction(getPractitionerUseCase, ["PractitionersService"]);
  container.bind("CreatePractitioner").toHigherOrderFunction(createPractitionerUseCase, ["PractitionersService"]);
  container.bind("UpdatePractitioner").toHigherOrderFunction(updatePractitionerUseCase, ["PractitionersService"]);
  container.bind("DeletePractitioner").toHigherOrderFunction(deletePractitionerUseCase, ["PractitionersService"]);
  container.bind("SearchPractitionerOptions").toHigherOrderFunction(searchPractitionerOptionsUseCase, ["PractitionersService"]);
  container.bind("ViewPractitioner").toHigherOrderFunction(viewPractitionerUseCase, ["PractitionersService"]);
}
