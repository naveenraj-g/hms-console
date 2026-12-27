import { unstable_rethrow } from "next/navigation";
import type { Actor } from "@/modules/shared/entities/auth/actor";
import { logger } from "@/modules/shared/server/logging";
import { findPerformer, inGroups, instant, WRITE } from "@/modules/shared/server/vitals/write-helpers";
import type { GraphQLClient } from "@/modules/shared/server/graphql";
import { CHARGE_SYSTEM, CURRENCY, MEDICINE_CHARGE_SYSTEM, type BillMedicine, type BillOrder, type Charge, type Invoice, type PatientBilling } from "../../../entities/billing";
import type { BillingService } from "../../domain/billing.service";
import { createCharge, createInvoice, searchCharges, searchDispenses, searchInvoices, searchMedicines, searchOrders, updateCharge, updateInvoice } from "./billing.documents";
import { medicineCoding, toCharges, toInvoices, toMedicines, toOrders } from "./billing.mapper";
import { readMedicinePrices, readPrices } from "./prices.reader";

const money = (value: number) => ({ value, currency: CURRENCY });

/** The billing desk's records, through the gateway: orders and prices (read), charges and invoices (written with the cashier's own token and name). */
export class BillingGraphqlService implements BillingService {
  constructor(private readonly gateway: GraphQLClient) {}

  /** The pharmacy's decisions. If they cannot be read (logged) no medicine can be charged: billing never guesses a quantity. */
  private async readDispenses(actor: Actor, patientId: string) {
    try {
      return (await this.gateway.execute(searchDispenses(patientId), actor)).searchFhirMedicationDispenses.medicationDispenses;
    } catch (error) {
      unstable_rethrow(error);
      logger.warn("Could not read the pharmacy's dispenses for billing", { requestId: actor.requestId, reason: error instanceof Error ? error.message.slice(0, 200) : "unknown" });
      return [];
    }
  }

  async read(actor: Actor, patientId: string): Promise<PatientBilling> {
    const [orderData, medicineData, chargeData, invoiceData, dispenses] = await Promise.all([
      this.gateway.execute(searchOrders(patientId), actor),
      this.gateway.execute(searchMedicines(patientId), actor),
      this.gateway.execute(searchCharges(patientId), actor),
      this.gateway.execute(searchInvoices(patientId), actor),
      this.readDispenses(actor, patientId),
    ]);
    const page = orderData.searchFhirServiceRequests;
    const codes = page.serviceRequests.flatMap((request) => request.code?.coding?.filter((coding) => coding.system === "http://loinc.org").map((coding) => coding.code ?? "") ?? []).filter(Boolean);
    const medicinePage = medicineData.searchFhirMedicationRequests;
    const medicineCodings = medicinePage.medicationRequests.flatMap((request) => medicineCoding(request) ?? []);
    const [prices, medicinePrices] = await Promise.all([readPrices(this.gateway, actor, codes), readMedicinePrices(this.gateway, actor, medicineCodings)]);

    // A charge's list price is the price of the record it was made for: a test's price, or one unit's price times the quantity.
    const listAmount = new Map<string, number>();
    for (const request of page.serviceRequests) {
      const code = request.code?.coding?.find((coding) => coding.system === "http://loinc.org")?.code;
      const price = code ? prices.get(code) : null;
      if (price) listAmount.set(`order|${request.id}`, price.amount);
    }
    const unitPrice = new Map<string, number>();
    for (const request of medicinePage.medicationRequests) {
      const coding = medicineCoding(request);
      const price = coding ? medicinePrices.get(`${coding.system}|${coding.code}`) : null;
      if (price) unitPrice.set(request.id, price.amount);
    }
    const charges = toCharges(chargeData.searchFhirChargeItems.chargeItems, (kind, orderId, quantity) => {
      if (kind === "order") return listAmount.get(`order|${orderId}`);
      const unit = unitPrice.get(orderId);
      return unit === undefined ? undefined : Math.round(unit * quantity * 100) / 100;
    });
    const invoices = toInvoices(invoiceData.searchFhirInvoices.invoices, charges);
    return {
      orders: toOrders(page.serviceRequests, page.included, prices, charges, invoices),
      medicines: toMedicines(medicinePage.medicationRequests, medicinePage.included, medicinePrices, charges, invoices, dispenses),
      charges,
      invoices,
    };
  }

  async addToBill(actor: Actor, patientId: string, orders: BillOrder[]): Promise<void> {
    const enterer = await findPerformer(this.gateway, actor);
    const at = instant();
    await inGroups(
      orders.map((order) => () =>
        this.gateway.execute(
          createCharge({
            resourceType: "ChargeItem",
            identifier: [{ system: CHARGE_SYSTEM, value: order.id }],
            status: "planned",
            code: { coding: [{ system: "http://loinc.org", code: order.testCode }], text: order.test },
            subject: { reference: `Patient/${patientId}` },
            ...(order.encounterId && { context: { reference: `Encounter/${order.encounterId}` } }),
            // The price definition the amount came from (the charge itself holds an amount only when the cashier changes it).
            ...(order.price && { definitionCanonical: [order.price.definitionUrl] }),
            quantity: { value: 1 },
            enterer,
            enteredDate: at,
            supportingInformation: [{ reference: `ServiceRequest/${order.id}` }],
          }),
          actor,
          WRITE,
        ),
      ),
    );
  }

  async addMedicinesToBill(actor: Actor, patientId: string, items: { medicine: BillMedicine; quantity: number }[]): Promise<void> {
    const enterer = await findPerformer(this.gateway, actor);
    const at = instant();
    await inGroups(
      items.map(({ medicine, quantity }) => () =>
        this.gateway.execute(
          createCharge({
            resourceType: "ChargeItem",
            identifier: [{ system: MEDICINE_CHARGE_SYSTEM, value: medicine.id }],
            status: "planned",
            code: { coding: [{ system: medicine.system, code: medicine.code }], text: medicine.name },
            subject: { reference: `Patient/${patientId}` },
            ...(medicine.encounterId && { context: { reference: `Encounter/${medicine.encounterId}` } }),
            ...(medicine.price && { definitionCanonical: [medicine.price.definitionUrl] }),
            // The units the pharmacist prepared (the dispense), and what a unit is: the pharmacy hands over exactly this many.
            quantity: { value: quantity, ...(medicine.price?.unit && { unit: medicine.price.unit }) },
            enterer,
            enteredDate: at,
            supportingInformation: [{ reference: `MedicationRequest/${medicine.id}` }],
          }),
          actor,
          WRITE,
        ),
      ),
    );
  }

  async setAmount(actor: Actor, charge: Charge, change: { amount: number; reason: string } | null): Promise<void> {
    await this.gateway.execute(
      updateCharge(charge.id, change ? { priceOverride: money(change.amount), overrideReason: change.reason } : { priceOverride: null, overrideReason: null }),
      actor,
      WRITE,
    );
  }

  async removeCharge(actor: Actor, charge: Charge): Promise<void> {
    await this.gateway.execute(updateCharge(charge.id, { status: "entered-in-error" }), actor, WRITE);
  }

  async createInvoice(actor: Actor, patientId: string, charges: Charge[]): Promise<void> {
    const cashier = await findPerformer(this.gateway, actor);
    const total = charges.reduce((sum, charge) => sum + charge.amount, 0);
    await this.gateway.execute(
      createInvoice({
        resourceType: "Invoice",
        status: "issued",
        subject: { reference: `Patient/${patientId}` },
        date: instant(),
        participant: [{ role: { text: "Cashier" }, actor: cashier }],
        // Each line keeps the amount of this moment, so a later change of the rates never alters this bill.
        lineItem: charges.map((charge, index) => ({
          sequence: index + 1,
          // A medicine's line says how many units it is for.
          chargeItemReference: { reference: `ChargeItem/${charge.id}`, display: charge.kind === "medicine" ? `${charge.test} × ${charge.quantity}${charge.unit ? ` ${charge.unit}` : ""}` : charge.test },
          priceComponent: [{ type: "base", code: { text: charge.test }, amount: money(charge.amount) }],
        })),
        totalNet: money(total),
        totalGross: money(total),
      }),
      actor,
      WRITE,
    );
    await inGroups(charges.map((charge) => () => this.gateway.execute(updateCharge(charge.id, { status: "billed" }), actor, WRITE)));
  }

  async markPaid(actor: Actor, invoice: Invoice, payment: string): Promise<void> {
    const cashier = await findPerformer(this.gateway, actor);
    await this.gateway.execute(updateInvoice(invoice.id, { status: "balanced", note: [{ text: payment, time: instant(), authorReference: cashier }] }), actor, WRITE);
  }
}
