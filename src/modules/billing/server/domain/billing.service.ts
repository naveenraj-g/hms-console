import type { Actor } from "@/modules/shared/entities/auth/actor";
import type { BillMedicine, BillOrder, Charge, Invoice, PatientBilling } from "../../entities/billing";

/** What the billing desk needs from the clinic's records (the "port"). */
export interface BillingService {
  /** The patient's orders with their prices, their charges and their invoices. */
  read(actor: Actor, patientId: string): Promise<PatientBilling>;
  /** One charge for each order, `planned` (on the bill being made). The orders are checked by the use case. */
  addToBill(actor: Actor, patientId: string, orders: BillOrder[]): Promise<void>;
  /** One charge for each prescribed medicine, `planned`, for the quantity the cashier gave (units). The medicines are checked by the use case. */
  addMedicinesToBill(actor: Actor, patientId: string, items: { medicine: BillMedicine; quantity: number }[]): Promise<void>;
  /** The charge's amount: a new one with its reason, or back to the list price (`null`). */
  setAmount(actor: Actor, charge: Charge, change: { amount: number; reason: string } | null): Promise<void>;
  /** Takes a charge off the bill (entered in error). */
  removeCharge(actor: Actor, charge: Charge): Promise<void>;
  /** One issued Invoice for the charges, which become `billed`. */
  createInvoice(actor: Actor, patientId: string, charges: Charge[]): Promise<void>;
  /** The invoice is paid: `balanced`, with how it was paid. */
  markPaid(actor: Actor, invoice: Invoice, payment: string): Promise<void>;
}
