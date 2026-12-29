import type { TypedContainer } from "@evyweb/ioctopus";
import {
  createMedicationFromJsonUseCase,
  createMedicationUseCase,
  deleteMedicationUseCase,
  getMedicationUseCase,
  listMedicationsUseCase,
  searchMedicationOptionsUseCase,
  updateMedicationUseCase,
  viewMedicationUseCase,
} from "../../../application/medications";
import { MedicationsGraphqlService } from "../../../infrastructure/medications";
import type { AdministrationRegistry } from "../../types";

/** Medications: the service (built on the gateway client), then each use case. */
export function registerMedicationsModule(container: TypedContainer<AdministrationRegistry>) {
  container.bind("MedicationsService").toClass(MedicationsGraphqlService, ["GraphQLClient"]);
  container.bind("SearchMedicationOptions").toHigherOrderFunction(searchMedicationOptionsUseCase, ["MedicationsService"]);
  container.bind("ListMedications").toHigherOrderFunction(listMedicationsUseCase, ["MedicationsService"]);
  container.bind("GetMedication").toHigherOrderFunction(getMedicationUseCase, ["MedicationsService"]);
  container.bind("ViewMedication").toHigherOrderFunction(viewMedicationUseCase, ["MedicationsService"]);
  container.bind("CreateMedication").toHigherOrderFunction(createMedicationUseCase, ["MedicationsService"]);
  container
    .bind("CreateMedicationFromJson")
    .toHigherOrderFunction(createMedicationFromJsonUseCase, ["MedicationsService"]);
  container.bind("UpdateMedication").toHigherOrderFunction(updateMedicationUseCase, ["MedicationsService"]);
  container.bind("DeleteMedication").toHigherOrderFunction(deleteMedicationUseCase, ["MedicationsService"]);
}
