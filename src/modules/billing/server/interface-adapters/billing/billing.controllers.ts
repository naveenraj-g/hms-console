import "server-only";

import { getActor } from "@/modules/shared/server/auth/actor";
import type { AddMedicinesToBillInput, AddToBillInput, GenerateInvoiceInput, MarkPaidInput, RemoveChargeInput, SetPriceInput } from "../../../entities/billing";
import { billing } from "../../di";

/** One patient with their orders, charges and invoices. */
export async function getPatientBillingController(patientId: string) {
  const actor = await getActor();
  const patient = await billing("GetBillingPatient")(actor, patientId);
  return { patient, billing: await billing("GetPatientBilling")(actor, patient.id) };
}
export async function addToBillController(input: AddToBillInput) {
  return billing("AddToBill")(await getActor(), input);
}
export async function addMedicinesToBillController(input: AddMedicinesToBillInput) {
  return billing("AddMedicinesToBill")(await getActor(), input);
}
export async function setPriceController(input: SetPriceInput) {
  return billing("SetPrice")(await getActor(), input);
}
export async function removeChargeController(input: RemoveChargeInput) {
  return billing("RemoveCharge")(await getActor(), input);
}
export async function generateInvoiceController(input: GenerateInvoiceInput) {
  return billing("GenerateInvoice")(await getActor(), input);
}
export async function markPaidController(input: MarkPaidInput) {
  return billing("MarkPaid")(await getActor(), input);
}
