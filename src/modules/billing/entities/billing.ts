import { z } from "zod";
import { isFhirId } from "./billing-patient";

export const CURRENCY = "INR";
/** A charge names the order it was made for by this identifier (system, then the ServiceRequest id as the value). */
export const CHARGE_SYSTEM = "urn:hms:charge";

/** SNOMED code of the order category "Imaging": those orders belong to Radiology. */
const IMAGING_CODE = "363679005";

/** What an order costs, from the clinic's price definition (a ChargeItemDefinition found through the test's ActivityDefinition). */
export interface OrderPrice {
  amount: number;
  /** The definition's canonical address, saved on the charge so it can be traced back. */
  definitionUrl: string;
}

/** Where an order is in the billing: not yet charged, on the bill being made, on an issued invoice, or paid. */
export type BillState = "not-charged" | "charged" | "invoiced" | "paid";

/** One test or scan the doctor ordered, with its price and its billing state. */
export interface BillOrder {
  id: string;
  test: string;
  /** The LOINC code the order carries; the price is found with it. */
  testCode: string;
  kind: "lab" | "imaging";
  orderedAt: string;
  doctor: string;
  /** Null when the clinic has no price for this test. */
  price: OrderPrice | null;
  state: BillState;
  /** The Encounter the order belongs to, when it says so (saved as the charge's context). */
  encounterId: string;
}

export const isImagingCategory = (category: { code: string; text: string }): boolean =>
  category.code ? category.code === IMAGING_CODE : /\b(imaging|radiolog)/i.test(category.text);

/** One line of the bill being made (a ChargeItem that is `planned`) or already billed. */
export interface Charge {
  id: string;
  orderId: string;
  test: string;
  status: string;
  /** What the price definition says. */
  listAmount: number;
  /** What is charged: the list price, or the amount the cashier typed. */
  amount: number;
  /** Why the amount is not the list price (empty when it is). */
  reason: string;
  enteredAt: string;
  by: string;
}

export interface InvoiceLine {
  chargeId: string;
  test: string;
  amount: number;
}

export interface Invoice {
  id: string;
  /** What the patient sees on the paper: INV-<id>. */
  number: string;
  status: string;
  date: string;
  total: number;
  lines: InvoiceLine[];
  /** How it was paid ("Paid by cash"), and when; empty until then. */
  payment: string;
  paidAt: string;
}

/** Everything the billing page of one patient shows. */
export interface PatientBilling {
  orders: BillOrder[];
  charges: Charge[];
  invoices: Invoice[];
}

const id = z.string().regex(/^[A-Za-z0-9\-.]{1,64}$/);
const money = z
  .string()
  .trim()
  .refine((value) => /^\d{1,7}(\.\d{1,2})?$/.test(value), "validation.invalidType");

export const AddToBillSchema = z.object({
  patientId: id,
  orderIds: z.array(id).min(1, "validation.required").max(30),
});
export type AddToBillInput = z.infer<typeof AddToBillSchema>;

export const SetPriceSchema = z.object({
  patientId: id,
  chargeId: id,
  amount: money,
  /** Required by the use case when the amount differs from the list price. */
  reason: z.string().trim().max(200).default(""),
});
export type SetPriceInput = z.infer<typeof SetPriceSchema>;

export const RemoveChargeSchema = z.object({ patientId: id, chargeId: id });
export type RemoveChargeInput = z.infer<typeof RemoveChargeSchema>;

export const GenerateInvoiceSchema = z.object({ patientId: id });
export type GenerateInvoiceInput = z.infer<typeof GenerateInvoiceSchema>;

export const PAYMENT_METHODS = ["cash", "upi", "card"] as const;
export const MarkPaidSchema = z.object({ patientId: id, invoiceId: id, method: z.enum(PAYMENT_METHODS) });
export type MarkPaidInput = z.infer<typeof MarkPaidSchema>;

export const billingPaths = {
  list: "/billing/patients",
  patient: (patientId: string) => `/billing/patients/${encodeURIComponent(patientId)}`,
};

export { isFhirId };
