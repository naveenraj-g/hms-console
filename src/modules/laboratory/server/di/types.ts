import type { GraphQLClient } from "@/modules/shared/server/graphql";
import type { GetMe, ListPatientOrders, ListPathologyOrders, RespondToOrder } from "../application/orders";
import type { GetWork, RecordSample, RecordScan, ReleaseReport, SaveResults, ViewReport } from "../application/work";
import type { LabWorkService } from "../domain/work.service";
import type { GetLabPatient, ListLabPatients } from "../application/patients";
import type { LabPatientsService } from "../domain/patients.service";
import type { LabOrdersService } from "../domain/orders.service";

/** Every key the module's container knows, and its type. */
export interface LaboratoryRegistry {
  GraphQLClient: GraphQLClient;
  LabOrdersService: LabOrdersService;
  ListPathologyOrders: ListPathologyOrders;
  ListPatientOrders: ListPatientOrders;
  LabPatientsService: LabPatientsService;
  ListLabPatients: ListLabPatients;
  GetLabPatient: GetLabPatient;
  GetMe: GetMe;
  RespondToOrder: RespondToOrder;
  LabWorkService: LabWorkService;
  GetWork: GetWork;
  RecordSample: RecordSample;
  RecordScan: RecordScan;
  SaveResults: SaveResults;
  ReleaseReport: ReleaseReport;
  ViewReport: ViewReport;
}
