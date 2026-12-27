import type { GraphQLClient } from "@/modules/shared/server/graphql";
import type { GetMe, GetPharmacyPatient, ListPharmacyPatients } from "../application/patients";
import type { DispensePrescription, ListPatientPrescriptions, PreparePrescription } from "../application/prescriptions";
import type { PharmacyPatientsService } from "../domain/patients.service";
import type { PrescriptionsService } from "../domain/prescriptions.service";

/** Every key the module's container knows, and its type. */
export interface PharmacyRegistry {
  GraphQLClient: GraphQLClient;
  PharmacyPatientsService: PharmacyPatientsService;
  ListPharmacyPatients: ListPharmacyPatients;
  GetPharmacyPatient: GetPharmacyPatient;
  GetMe: GetMe;
  PrescriptionsService: PrescriptionsService;
  ListPatientPrescriptions: ListPatientPrescriptions;
  PreparePrescription: PreparePrescription;
  DispensePrescription: DispensePrescription;
}
