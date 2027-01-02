import { asList, asRecord, conceptText, humanName, keyOf, type Raw } from "@/modules/shared/server/fhir/fhir-json";
import { CHARGE_SYSTEM, CURRENCY, MEDICINE_CHARGE_SYSTEM, isImagingCategory, type BillMedicine, type MedicineDispense, type BillOrder, type BillState, type Charge, type Invoice, type OrderPrice } from "../../../entities/billing";
import type { ChargeNode, DefinitionNode, DispenseNode, InvoiceNode, MedicineNode, RequestNode } from "./billing.documents";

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

/** The price of ONE unit of a medicine and what a unit is: the price line is written "Price per tablet" (see the fhir-server's price files). */
export function medicinePrice(definition: DefinitionNode | undefined): (OrderPrice & { unit: string }) | null {
  const base = basePrice(definition);
  if (!base || !definition) return null;
  const component = (definition.propertyGroup ?? []).flatMap((group) => group.priceComponent ?? []).find((item) => item.type === "base");
  const unit = /\bper\s+(.+)$/i.exec(component?.code?.text ?? "")?.[1]?.trim() ?? "";
  return { ...base, unit };
}

const idOf = (reference: string | null | undefined): string => reference?.split("/")[1] ?? "";

/**
 * The charges of one patient, a test's or a medicine's (told apart by the identifier's system). `listAmountOf` gives what the
 * price definition says for that record: the price of a test, or the price of one unit times the quantity for a medicine.
 */
export function toCharges(nodes: ChargeNode[], listAmountOf: (kind: Charge["kind"], orderId: string, quantity: number) => number | undefined): Charge[] {
  return nodes.flatMap((node) => {
    const testId = node.identifier?.find((item) => item.system === CHARGE_SYSTEM)?.value;
    const medicineId = node.identifier?.find((item) => item.system === MEDICINE_CHARGE_SYSTEM)?.value;
    const orderId = testId ?? medicineId;
    if (!orderId) return [];
    const kind: Charge["kind"] = testId ? "order" : "medicine";
    const quantity = kind === "medicine" ? number(node.quantity?.value) || 1 : 1;
    const listed = listAmountOf(kind, orderId, quantity);
    const override = node.priceOverride?.value;
    const amount = override === null || override === undefined ? (listed ?? 0) : number(override);
    return [
      {
        id: node.id,
        kind,
        orderId,
        test: conceptText(node.code),
        quantity,
        unit: kind === "medicine" ? (node.quantity?.unit ?? "") : "",
        status: node.status,
        listAmount: listed ?? amount,
        amount,
        reason: node.overrideReason ?? "",
        enteredAt: node.enteredDate ?? "",
        by: node.enterer?.display ?? "",
      },
    ];
  });
}

export function toInvoices(nodes: InvoiceNode[], charges: Charge[]): Invoice[] {
  const kindOf = new Map(charges.map((charge) => [charge.id, charge.kind]));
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
    kinds: [...new Set((node.lineItem ?? []).map((line) => kindOf.get(idOf(line.chargeItemReference?.reference))).filter((kind): kind is "order" | "medicine" => Boolean(kind)))],
    payment: node.note?.[0]?.text ?? "",
    paidAt: node.note?.[0]?.time ?? "",
  }));
}

/** Where a record is in the billing, from its live charge (none, on the bill being made, on an invoice, or paid). */
function stateOf(charge: Charge | undefined, invoices: Invoice[]): BillState {
  if (!charge) return "not-charged";
  if (charge.status === "planned") return "charged";
  const invoice = invoices.find((item) => item.lines.some((line) => line.chargeId === charge.id) && item.status !== "cancelled" && item.status !== "entered-in-error");
  return invoice?.status === "balanced" ? "paid" : "invoiced";
}

const MEDICINE_SYSTEMS = [
  "https://hms.drgodly.com/fhir/CodeSystem/kumaran-medicines",
  "http://www.nlm.nih.gov/research/umls/rxnorm",
  "http://snomed.info/sct",
];

/** The code a prescription carries for its medicine (the clinic's own code, RxNorm or SNOMED CT), the key its price is found with. */
export const medicineCoding = (node: MedicineNode): { system: string; code: string } | null => {
  const coding = node.medicationCodeableConcept?.coding?.find((item) => item.system && item.code && MEDICINE_SYSTEMS.includes(item.system));
  return coding?.system && coding.code ? { system: coding.system, code: coding.code } : null;
};

const DISPENSE_SYSTEM = "urn:hms:dispense";
const DISPENSE_STATUSES: readonly string[] = ["preparation", "completed", "on-hold", "declined"];

/** The pharmacy's decision for a prescription, found by the identifier it was written with. A cancelled or mistaken one counts as none. */
export function dispenseFor(requestId: string, dispenses: DispenseNode[]): MedicineDispense | null {
  const node = dispenses.find((item) => DISPENSE_STATUSES.includes(item.status) && item.identifier?.some((id) => id.system === DISPENSE_SYSTEM && id.value === requestId));
  if (!node) return null;
  return { status: node.status as MedicineDispense["status"], quantity: number(node.quantity?.value), reason: node.statusReasonCodeableConcept?.text ?? node.note?.[0]?.text ?? "" };
}

/** The prescriptions with the price of one unit, the pharmacy's decision and where each is in the billing. */
export function toMedicines(requests: MedicineNode[], included: unknown, prices: Map<string, (OrderPrice & { unit: string }) | null>, charges: Charge[], invoices: Invoice[], dispenses: DispenseNode[]): BillMedicine[] {
  const people = new Map(asList(included).map((item) => [keyOf(asRecord(item)), asRecord(item) as Raw]));
  return requests.map((request) => {
    const coding = medicineCoding(request);
    const charge = charges.find((item) => item.kind === "medicine" && item.orderId === request.id && item.status !== "entered-in-error" && item.status !== "aborted");
    const doctor = people.get(request.requester?.reference ?? "") ?? {};
    const dosage = request.dosageInstruction?.[0];
    return {
      id: request.id,
      name: conceptText(request.medicationCodeableConcept) || request.id,
      code: coding?.code ?? "",
      system: coding?.system ?? "",
      dosage: [dosage?.text, dosage?.patientInstruction].filter(Boolean).join(". "),
      orderedAt: request.authoredOn ?? "",
      doctor: humanName(doctor.name) || request.requester?.display || "",
      price: coding ? (prices.get(`${coding.system}|${coding.code}`) ?? null) : null,
      state: stateOf(charge, invoices),
      encounterId: request.encounter?.reference?.startsWith("Encounter/") ? idOf(request.encounter.reference) : "",
      requestedQuantity: number(request.dispenseRequest?.quantity?.value),
      requestedUnit: request.dispenseRequest?.quantity?.unit ?? "",
      dispense: dispenseFor(request.id, dispenses),
    };
  });
}

/** The orders with their price and where each is in the billing. Orders without a LOINC code cannot be priced and are left out. */
export function toOrders(requests: RequestNode[], included: unknown, prices: Map<string, OrderPrice | null>, charges: Charge[], invoices: Invoice[]): BillOrder[] {
  const people = new Map(asList(included).map((item) => [keyOf(asRecord(item)), asRecord(item) as Raw]));
  return requests.flatMap((request) => {
    const testCode = request.code?.coding?.find((coding) => coding.system === LOINC)?.code ?? "";
    if (!testCode) return [];
    const charge = charges.find((item) => item.kind === "order" && item.orderId === request.id && item.status !== "entered-in-error" && item.status !== "aborted");
    const state = stateOf(charge, invoices);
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
