import { asList, asRecord, conceptText, humanName, keyOf, type Raw } from "@/modules/shared/server/fhir/fhir-json";
import { CHARGE_SYSTEM, CURRENCY, isImagingCategory, type BillOrder, type BillState, type Charge, type Invoice, type OrderPrice } from "../../../entities/billing";
import type { ChargeNode, DefinitionNode, InvoiceNode, RequestNode } from "./billing.documents";

const LOINC = "http://loinc.org";
const number = (value: number | string | null | undefined): number => {
  const parsed = Number(value ?? 0);
  return Number.isFinite(parsed) ? parsed : 0;
};

/** The base price of a price definition in rupees; null when it has none. */
export function basePrice(definition: DefinitionNode | undefined): OrderPrice | null {
  if (!definition || (definition.status && definition.status !== "active")) return null;
  const components = (definition.propertyGroup ?? []).flatMap((group) => group.priceComponent ?? []);
  const base = components.find((component) => component.type === "base" && (component.amount?.currency ?? CURRENCY) === CURRENCY);
  const amount = number(base?.amount?.value);
  return base && amount > 0 && definition.url ? { amount, definitionUrl: definition.url } : null;
}

const idOf = (reference: string | null | undefined): string => reference?.split("/")[1] ?? "";

export function toCharges(nodes: ChargeNode[], listAmountOf: (orderId: string) => number | undefined): Charge[] {
  return nodes.flatMap((node) => {
    const orderId = node.identifier?.find((item) => item.system === CHARGE_SYSTEM)?.value;
    if (!orderId) return [];
    const override = node.priceOverride?.value;
    const amount = override === null || override === undefined ? (listAmountOf(orderId) ?? 0) : number(override);
    return [
      {
        id: node.id,
        orderId,
        test: conceptText(node.code),
        status: node.status,
        listAmount: listAmountOf(orderId) ?? amount,
        amount,
        reason: node.overrideReason ?? "",
        enteredAt: node.enteredDate ?? "",
        by: node.enterer?.display ?? "",
      },
    ];
  });
}

export function toInvoices(nodes: InvoiceNode[]): Invoice[] {
  return nodes.map((node) => ({
    id: node.id,
    number: `INV-${node.id}`,
    status: node.status,
    date: node.date ?? "",
    total: number(node.totalGross?.value),
    lines: (node.lineItem ?? []).map((line) => ({
      chargeId: idOf(line.chargeItemReference?.reference),
      test: line.chargeItemReference?.display ?? "",
      amount: number(line.priceComponent?.find((component) => component.type === "base")?.amount?.value),
    })),
    payment: node.note?.[0]?.text ?? "",
    paidAt: node.note?.[0]?.time ?? "",
  }));
}

/** The orders with their price and where each is in the billing. Orders without a LOINC code cannot be priced and are left out. */
export function toOrders(requests: RequestNode[], included: unknown, prices: Map<string, OrderPrice | null>, charges: Charge[], invoices: Invoice[]): BillOrder[] {
  const people = new Map(asList(included).map((item) => [keyOf(asRecord(item)), asRecord(item) as Raw]));
  return requests.flatMap((request) => {
    const testCode = request.code?.coding?.find((coding) => coding.system === LOINC)?.code ?? "";
    if (!testCode) return [];
    const charge = charges.find((item) => item.orderId === request.id && item.status !== "entered-in-error" && item.status !== "aborted");
    let state: BillState = "not-charged";
    if (charge?.status === "planned") state = "charged";
    else if (charge) {
      const invoice = invoices.find((item) => item.lines.some((line) => line.chargeId === charge.id) && item.status !== "cancelled" && item.status !== "entered-in-error");
      state = invoice?.status === "balanced" ? "paid" : "invoiced";
    }
    const doctor = people.get(request.requester?.reference ?? "") ?? {};
    return [
      {
        id: request.id,
        test: conceptText(request.code) || request.id,
        testCode,
        kind: isImagingCategory({ code: request.category?.[0]?.coding?.find((coding) => coding.code)?.code ?? "", text: request.category?.[0]?.text ?? "" }) ? "imaging" : "lab",
        orderedAt: request.authoredOn ?? "",
        doctor: humanName(doctor.name) || request.requester?.display || "",
        price: prices.get(testCode) ?? null,
        state,
        encounterId: request.encounter?.reference?.startsWith("Encounter/") ? idOf(request.encounter.reference) : "",
      },
    ];
  });
}
