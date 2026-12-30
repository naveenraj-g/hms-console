import type { GraphQLClient } from "@/modules/shared/server/graphql";
import type { CancelAdmission, CreateAdmission, DischargeAdmission, ListInHospital, ListPatientAdmissions, ListPlannedAdmissions, StartAdmission, TransferAdmission, ViewAdmission } from "../application/admissions";
import type { ListBeds, SetBedStatus } from "../application/beds";
import type { GetInpatientPatient, GetMe, ListInpatientPatients } from "../application/patients";
import type { InpatientAdmissionsService } from "../domain/admissions.service";
import type { BedsService } from "../domain/beds.service";
import type { InpatientPatientsService } from "../domain/patients.service";

/** Every key the module's container knows, and its type. */
export interface InpatientRegistry {
  GraphQLClient: GraphQLClient;
  InpatientPatientsService: InpatientPatientsService;
  ListInpatientPatients: ListInpatientPatients;
  GetInpatientPatient: GetInpatientPatient;
  GetMe: GetMe;
  InpatientAdmissionsService: InpatientAdmissionsService;
  ListPatientAdmissions: ListPatientAdmissions;
  ListPlannedAdmissions: ListPlannedAdmissions;
  ListInHospital: ListInHospital;
  CreateAdmission: CreateAdmission;
  StartAdmission: StartAdmission;
  ViewAdmission: ViewAdmission;
  TransferAdmission: TransferAdmission;
  CancelAdmission: CancelAdmission;
  DischargeAdmission: DischargeAdmission;
  BedsService: BedsService;
  ListBeds: ListBeds;
  SetBedStatus: SetBedStatus;
}
