import type { TypedContainer } from "@evyweb/ioctopus";
import { getOpenAdmissionUseCase, requestAdmissionUseCase } from "../../../application/admissions";
import { AdmissionsGraphqlService } from "../../../infrastructure/admissions";
import type { PractitionerRegistry } from "../../types";

export function registerAdmissionsModule(container: TypedContainer<PractitionerRegistry>) {
  container.bind("AdmissionsService").toClass(AdmissionsGraphqlService, ["GraphQLClient"]);
  container.bind("GetOpenAdmission").toHigherOrderFunction(getOpenAdmissionUseCase, ["AdmissionsService"]);
  container.bind("RequestAdmission").toHigherOrderFunction(requestAdmissionUseCase, ["AdmissionsService", "VisitsService"]);
}
