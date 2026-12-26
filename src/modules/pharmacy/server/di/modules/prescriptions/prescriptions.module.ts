import type { TypedContainer } from "@evyweb/ioctopus";
import { dispensePrescriptionUseCase, listPatientPrescriptionsUseCase } from "../../../application/prescriptions";
import { PrescriptionsGraphqlService } from "../../../infrastructure/prescriptions";
import type { PharmacyRegistry } from "../../types";

export function registerPrescriptionsModule(container: TypedContainer<PharmacyRegistry>) {
  container.bind("PrescriptionsService").toClass(PrescriptionsGraphqlService, ["GraphQLClient"]);
  container.bind("ListPatientPrescriptions").toHigherOrderFunction(listPatientPrescriptionsUseCase, ["PrescriptionsService"]);
  container.bind("DispensePrescription").toHigherOrderFunction(dispensePrescriptionUseCase, ["PrescriptionsService"]);
}
