import { z } from "zod";
import { inDateRange, matchesList } from "@/modules/shared/entities/table/url-filters";
import { isFhirId } from "./billing-patient";

export const CURRENCY = "INR";
/** A charge names the order it was made for by this identifier (system, then the ServiceRequest id as the value). */
export const CHARGE_SYSTEM = "urn:hms:charge";
/** The same for a medicine: the value is the MedicationRequest id (a different system, so two kinds of id never meet). */
export const MEDICINE_CHARGE_SYSTEM = "urn:hms:charge-medicine";

/** SNOMED code of the order category "Imaging": those orders belong to Radiology. */
const IMAGING_CODE = "363679005";

/** What an order costs, from the clinic's price definition (a ChargeItemDefinition found through the test's ActivityDefinition). */
export interface OrderPrice {
  amount: number;
  /** The definition's canonical address, saved on the charge so it can be traced back. */
  definitionUrl: string;
}

/** Where an order is in the billing: not yet charged, on the bill being made, on an issued invoice, or paid. */
export const BILL_STATES = ["not-charged", "charged", "invoiced", "paid"] as const;
export type BillState = (typeof BILL_STATES)[number];
/** The invoice statuses a table can be filtered by (the others are rare corrections). */
export const INVOICE_STATUSES = ["issued", "balanced"] as const;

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

/** One medicine the doctor prescribed (a MedicationRequest), with its price per unit and where it is in the billing. */
export interface BillMedicine {
  id: string;
  name: string;
  /** The coding the prescription carries (RxNorm or SNOMED CT); empty when the doctor typed the name. The price is found with it. */
  code: string;
  system: string;
  /** The doctor's dose and instructions as written (what was asked for). */
  dosage: string;
  orderedAt: string;
  doctor: string;
  /** What the clinic charges for ONE unit (a tablet, a vial ...). Null when the clinic has no price for it. */
  price: (OrderPrice & { unit: string }) | null;
  state: BillState;
  /** The Encounter the prescription belongs to, when it says so (saved as the charge's context). */
  encounterId: string;
  /** The total the doctor asked for (dose x times x days, worked out in the consultation form), and its unit; 0 when the doctor gave none. */
  requestedQuantity: number;
  requestedUnit: string;
  /** What the pharmacy decided (its MedicationDispense); null while the pharmacy has not looked at it. The bill follows this quantity, never the doctor's text. */
  dispense: MedicineDispense | null;
}

/** The pharmacy's decision for a prescription. Only `preparation` (a quantity fixed, waiting for the bill) or `completed` (handed over) can be charged. */
export interface MedicineDispense {
  status: "preparation" | "completed" | "on-hold" | "declined";
  /** Units the pharmacy will give (0 when on hold or declined). */
  quantity: number;
  /** Why less than asked, or why held or declined. */
  reason: string;
}

export const isImagingCategory = (category: { code: string; text: string }): boolean =>
  category.code ? category.code === IMAGING_CODE : /\b(imaging|radiolog)/i.test(category.text);

/** One line of the bill being made (a ChargeItem that is `planned`) or already billed. */
export interface Charge {
  id: string;
  /** What kind of record the charge is for: a test or scan (a ServiceRequest) or a medicine (a MedicationRequest). */
  kind: "order" | "medicine";
  /** The id of that ServiceRequest or MedicationRequest. */
  orderId: string;
  /** The test, scan or medicine name. */
  test: string;
  /** How many units of a medicine are charged (1 for a test), and what a unit is ("tablet"); the unit is empty for a test. */
  quantity: number;
  unit: string;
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
  /** Which desk the invoice belongs to: the kind of every charge on it (older invoices may hold both). */
  kinds: BillingKind[];
  /** How it was paid ("Paid by cash"), and when; empty until then. */
  payment: string;
  paidAt: string;
}

/** Everything the billing page of one patient shows. */
export interface PatientBilling {
  orders: BillOrder[];
  medicines: BillMedicine[];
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

export const AddMedicinesToBillSchema = z.object({
  patientId: id,
  // The units are the pharmacy's: the use case takes them from the prepared dispense, never from the browser.
  items: z.array(z.object({ requestId: id })).min(1, "validation.required").max(30),
});
export type AddMedicinesToBillInput = z.infer<typeof AddMedicinesToBillSchema>;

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

/** The billing desks: tests and scans (ServiceRequests), and medicines (MedicationRequests). Each has its own pages, bill and invoices. */
export const BILLING_KINDS = ["order", "medicine"] as const;
export type BillingKind = (typeof BILLING_KINDS)[number];
export const isBillingKind = (value: string): value is BillingKind => (BILLING_KINDS as readonly string[]).includes(value);

/** One invoice covers the charges of one desk, so it is made for a kind. */
export const GenerateInvoiceSchema = z.object({ patientId: id, kind: z.enum(BILLING_KINDS) });
export type GenerateInvoiceInput = z.infer<typeof GenerateInvoiceSchema>;

export const PAYMENT_METHODS = ["cash", "upi", "card"] as const;
export const MarkPaidSchema = z.object({ patientId: id, invoiceId: id, method: z.enum(PAYMENT_METHODS) });
export type MarkPaidInput = z.infer<typeof MarkPaidSchema>;

/** The first URL segment of each desk after `/billing`. */
const AREA: Record<BillingKind, string> = { order: "lab-orders", medicine: "medications" };
export const billingPaths = {
  list: (kind: BillingKind) => `/billing/${AREA[kind]}`,
  patient: (kind: BillingKind, patientId: string) => `/billing/${AREA[kind]}/${encodeURIComponent(patientId)}`,
};
/** Desks that are only placeholders for now: the page says it is not built yet. */
export const BILLING_SOON = {
  consultation: { path: "consultation", menuKey: "billing-consultation:read" },
  discharge: { path: "discharge", menuKey: "billing-discharge:read" },
  advancePayment: { path: "advance-payment", menuKey: "billing-advance-payment:read" },
} as const;
export type BillingSoonArea = keyof typeof BILLING_SOON;

/** The permission key that opens each desk (the menu item of the IAM billing app). */
export const BILLING_MENU_KEY: Record<BillingKind, string> = { order: "billing-lab-orders:read", medicine: "billing-medications:read" };

export { isFhirId };

/** The filters of the billing tables: read from the address by the server, which applies them before it sends the rows. */
export interface BillingFilters {
  orderState: string[];
  orderDate: string;
  medState: string[];
  medDate: string;
  chargeDate: string;
  invoiceStatus: string[];
  invoiceDate: string;
}

/** Narrows one patient's billing by the page's filters (state or status lists, and date ranges). */
export function filterBilling(billing: PatientBilling, filters: BillingFilters): PatientBilling {
  return {
    orders: billing.orders.filter((order) => matchesList(order.state, filters.orderState) && inDateRange(order.orderedAt, filters.orderDate)),
    medicines: billing.medicines.filter((medicine) => matchesList(medicine.state, filters.medState) && inDateRange(medicine.orderedAt, filters.medDate)),
    charges: billing.charges.filter((charge) => inDateRange(charge.enteredAt, filters.chargeDate)),
    invoices: billing.invoices.filter((invoice) => matchesList(invoice.status, filters.invoiceStatus) && inDateRange(invoice.date, filters.invoiceDate)),
  };
}
