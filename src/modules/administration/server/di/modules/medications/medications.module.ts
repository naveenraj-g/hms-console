import type { TypedContainer } from "@evyweb/ioctopus";
import { listMedicationsUseCase, viewMedicationUseCase } from "../../../application/medications";
import { MedicationsGraphqlService } from "../../../infrastructure/medications";
import type { AdministrationRegistry } from "../../types";

/** Medications: the service (built on the gateway client), then each use case. */
export function registerMedicationsModule(container: TypedContainer<AdministrationRegistry>) {
  container.bind("MedicationsService").toClass(MedicationsGraphqlService, ["GraphQLClient"]);
  container.bind("ListMedications").toHigherOrderFunction(listMedicationsUseCase, ["MedicationsService"]);
  container.bind("ViewMedication").toHigherOrderFunction(viewMedicationUseCase, ["MedicationsService"]);
}
