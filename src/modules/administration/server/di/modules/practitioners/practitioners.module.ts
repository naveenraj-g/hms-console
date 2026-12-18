import type { TypedContainer } from "@evyweb/ioctopus";
import {
  listPractitionersUseCase,
  getPractitionerUseCase,
  createPractitionerUseCase,
  createPractitionerFromJsonUseCase,
  updatePractitionerUseCase,
  deletePractitionerUseCase,
  viewPractitionerUseCase,
  searchPractitionerOptionsUseCase,
  listMyPractitionersUseCase,
  getPractitionerUserLinkUseCase,
  linkPractitionerUserUseCase,
  getPractitionerAccountUseCase,
  unlinkPractitionerUserUseCase,
} from "../../../application/practitioners";
import { PractitionersGraphqlService } from "../../../infrastructure/practitioners";
import { MembersIamService } from "@/modules/shared/server/members";
import type { AdministrationRegistry } from "../../types";

/** Practitioners: the service (built on the gateway client), then each use case with the service it needs. */
export function registerPractitionersModule(container: TypedContainer<AdministrationRegistry>) {
  container.bind("PractitionersService").toClass(PractitionersGraphqlService, ["GraphQLClient"]);
  container.bind("ListPractitioners").toHigherOrderFunction(listPractitionersUseCase, ["PractitionersService"]);
  container.bind("GetPractitioner").toHigherOrderFunction(getPractitionerUseCase, ["PractitionersService"]);
  container.bind("CreatePractitioner").toHigherOrderFunction(createPractitionerUseCase, ["PractitionersService"]);
  container.bind("CreatePractitionerFromJson").toHigherOrderFunction(createPractitionerFromJsonUseCase, ["PractitionersService"]);
  container.bind("UpdatePractitioner").toHigherOrderFunction(updatePractitionerUseCase, ["PractitionersService"]);
  container.bind("DeletePractitioner").toHigherOrderFunction(deletePractitionerUseCase, ["PractitionersService"]);
  container.bind("SearchPractitionerOptions").toHigherOrderFunction(searchPractitionerOptionsUseCase, ["PractitionersService"]);
  container.bind("ListMyPractitioners").toHigherOrderFunction(listMyPractitionersUseCase, ["PractitionersService"]);
  container.bind("GetPractitionerUserLink").toHigherOrderFunction(getPractitionerUserLinkUseCase, ["PractitionersService"]);
  container.bind("LinkPractitionerUser").toHigherOrderFunction(linkPractitionerUserUseCase, ["PractitionersService", "MembersService"]);
  // The staff a practitioner can be linked to come from IAM, not from the FHIR gateway.
  container.bind("MembersService").toClass(MembersIamService);
  container.bind("GetPractitionerAccount").toHigherOrderFunction(getPractitionerAccountUseCase, ["PractitionersService", "MembersService"]);
  container.bind("UnlinkPractitionerUser").toHigherOrderFunction(unlinkPractitionerUserUseCase, ["PractitionersService"]);
  container.bind("ViewPractitioner").toHigherOrderFunction(viewPractitionerUseCase, ["PractitionersService"]);
}
