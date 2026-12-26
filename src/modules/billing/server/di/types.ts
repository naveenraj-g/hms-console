import type { GraphQLClient } from "@/modules/shared/server/graphql";
import type { AddMedicinesToBill, AddToBill, GenerateInvoice, GetPatientBilling, MarkPaid, RemoveCharge, SetPrice } from "../application/billing";
import type { GetBillingPatient, GetMe, ListBillingPatients } from "../application/patients";
import type { BillingService } from "../domain/billing.service";
import type { BillingPatientsService } from "../domain/patients.service";

/** Every key the module's container knows, and its type. */
export interface BillingRegistry {
  GraphQLClient: GraphQLClient;
  BillingPatientsService: BillingPatientsService;
  ListBillingPatients: ListBillingPatients;
  GetBillingPatient: GetBillingPatient;
  GetMe: GetMe;
  BillingService: BillingService;
  GetPatientBilling: GetPatientBilling;
  AddToBill: AddToBill;
  AddMedicinesToBill: AddMedicinesToBill;
  SetPrice: SetPrice;
  RemoveCharge: RemoveCharge;
  GenerateInvoice: GenerateInvoice;
  MarkPaid: MarkPaid;
}
