import type { TypedContainer } from "@evyweb/ioctopus";
import {
  listPractitionerRolesUseCase,
  searchPractitionerRoleOptionsUseCase,
  getPractitionerRoleUseCase,
  createPractitionerRoleUseCase,
  createPractitionerRoleFromJsonUseCase,
  updatePractitionerRoleUseCase,
  deletePractitionerRoleUseCase,
  viewPractitionerRoleUseCase,
} from "../../../application/practitioner-roles";
import { PractitionerRolesGraphqlService } from "../../../infrastructure/practitioner-roles";
import type { AdministrationRegistry } from "../../types";

/** PractitionerRoles: the service (built on the gateway client), then each use case with the service it needs. */
export function registerPractitionerRolesModule(container: TypedContainer<AdministrationRegistry>) {
  container.bind("PractitionerRolesService").toClass(PractitionerRolesGraphqlService, ["GraphQLClient"]);
  container.bind("ListPractitionerRoles").toHigherOrderFunction(listPractitionerRolesUseCase, ["PractitionerRolesService"]);
  container.bind("SearchPractitionerRoleOptions").toHigherOrderFunction(searchPractitionerRoleOptionsUseCase, ["PractitionerRolesService"]);
  container.bind("GetPractitionerRole").toHigherOrderFunction(getPractitionerRoleUseCase, ["PractitionerRolesService"]);
  container.bind("CreatePractitionerRole").toHigherOrderFunction(createPractitionerRoleUseCase, ["PractitionerRolesService"]);
  container.bind("CreatePractitionerRoleFromJson").toHigherOrderFunction(createPractitionerRoleFromJsonUseCase, ["PractitionerRolesService"]);
  container.bind("UpdatePractitionerRole").toHigherOrderFunction(updatePractitionerRoleUseCase, ["PractitionerRolesService"]);
  container.bind("DeletePractitionerRole").toHigherOrderFunction(deletePractitionerRoleUseCase, ["PractitionerRolesService"]);
  container.bind("ViewPractitionerRole").toHigherOrderFunction(viewPractitionerRoleUseCase, ["PractitionerRolesService"]);
}
