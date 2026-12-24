import type { Actor } from "@/modules/shared/entities/auth/actor";
import { findPerformer, inGroups, instant, WRITE } from "@/modules/shared/server/vitals/write-helpers";
import type { GraphQLClient } from "@/modules/shared/server/graphql";
import { CHARGE_SYSTEM, CURRENCY, type BillOrder, type Charge, type Invoice, type PatientBilling } from "../../../entities/billing";
import type { BillingService } from "../../domain/billing.service";
import { createCharge, createInvoice, searchCharges, searchInvoices, searchOrders, updateCharge, updateInvoice } from "./billing.documents";
import { toCharges, toInvoices, toOrders } from "./billing.mapper";
import { readPrices } from "./prices.reader";

const money = (value: number) => ({ value, currency: CURRENCY });

/** The billing desk's records, through the gateway: orders and prices (read), charges and invoices (written with the cashier's own token and name). */
export class BillingGraphqlService implements BillingService {
  constructor(private readonly gateway: GraphQLClient) {}

  async read(actor: Actor, patientId: string): Promise<PatientBilling> {
    const [orderData, chargeData, invoiceData] = await Promise.all([
      this.gateway.execute(searchOrders(patientId), actor),
      this.gateway.execute(searchCharges(patientId), actor),
      this.gateway.execute(searchInvoices(patientId), actor),
    ]);
    const page = orderData.searchFhirServiceRequests;
    const codes = page.serviceRequests.flatMap((request) => request.code?.coding?.filter((coding) => coding.system === "http://loinc.org").map((coding) => coding.code ?? "") ?? []).filter(Boolean);
    const prices = await readPrices(this.gateway, actor, codes);

    // A charge's list price is the price of the order it was made for.
    const listAmount = new Map<string, number>();
    for (const request of page.serviceRequests) {
      const code = request.code?.coding?.find((coding) => coding.system === "http://loinc.org")?.code;
      const price = code ? prices.get(code) : null;
      if (price) listAmount.set(request.id, price.amount);
    }
    const charges = toCharges(chargeData.searchFhirChargeItems.chargeItems, (orderId) => listAmount.get(orderId));
    const invoices = toInvoices(invoiceData.searchFhirInvoices.invoices);
    return { orders: toOrders(page.serviceRequests, page.included, prices, charges, invoices), charges, invoices };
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
          chargeItemReference: { reference: `ChargeItem/${charge.id}`, display: charge.test },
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
