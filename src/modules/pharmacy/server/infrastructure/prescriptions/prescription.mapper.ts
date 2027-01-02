import { asList, asRecord, conceptText, humanName, keyOf, type Raw } from "@/modules/shared/server/fhir/fhir-json";
import { DISPENSE_SYSTEM, MEDICINE_CHARGE_SYSTEM, isDispenseStatus, type Dispense, type PaymentState, type Prescription } from "../../../entities/pharmacy";
import type { DispenseNode, PaymentNode, RequestNode } from "./prescription.documents";

const MEDICINE_SYSTEMS = [
  "https://hms.drgodly.com/fhir/CodeSystem/kumaran-medicines",
  "http://www.nlm.nih.gov/research/umls/rxnorm",
  "http://snomed.info/sct",
];
const number = (value: number | string | null | undefined): number => {
  const parsed = Number(value ?? 0);
  return Number.isFinite(parsed) ? parsed : 0;
};
const idOf = (reference: string | null | undefined): string => reference?.split("/")[1] ?? "";

/**
 * The payment state of one prescription, from its patient's charges and invoices (the billing desk's records): no charge is
 * `not-billed`; a charge that is not billed yet, or billed on an invoice that is not paid, is `awaiting`; billed on a paid
 * invoice is `paid`. Also returns the quantity and unit the billing desk charged (what is handed over).
 */
export function paymentOf(requestId: string, payment: PaymentNode): { state: PaymentState; quantity: number; unit: string } {
  const charge = payment.searchFhirChargeItems.chargeItems.find(
    (item) => item.identifier?.some((id) => id.system === MEDICINE_CHARGE_SYSTEM && id.value === requestId) && item.status !== "entered-in-error" && item.status !== "aborted",
  );
  if (!charge) return { state: "not-billed", quantity: 0, unit: "" };
  const quantity = number(charge.quantity?.value);
  const unit = charge.quantity?.unit ?? "";
  if (charge.status !== "billed") return { state: "awaiting", quantity, unit };
  const invoice = payment.searchFhirInvoices.invoices.find(
    (item) => item.status !== "cancelled" && item.status !== "entered-in-error" && item.lineItem?.some((line) => line.chargeItemReference?.reference === `ChargeItem/${charge.id}`),
  );
  return { state: invoice?.status === "balanced" ? "paid" : "awaiting", quantity, unit };
}

/** The dispense recorded for a prescription (the pharmacist's decision), found by the identifier it was written with. A cancelled or mistaken one counts as none. */
export function dispenseOf(requestId: string, dispenses: DispenseNode[]): Dispense | null {
  const node = dispenses.find((item) => isDispenseStatus(item.status) && item.identifier?.some((id) => id.system === DISPENSE_SYSTEM && id.value === requestId));
  if (!node || !isDispenseStatus(node.status)) return null;
  return {
    id: node.id,
    status: node.status,
    quantity: number(node.quantity?.value),
    unit: node.quantity?.unit ?? "",
    reason: node.statusReasonCodeableConcept?.text ?? node.note?.[0]?.text ?? "",
    preparedAt: node.whenPrepared ?? "",
    handedOverAt: node.whenHandedOver ?? "",
    by: node.performer?.[0]?.actor?.display ?? "",
  };
}

/** One prescription as the pharmacy shows it. `payment` is `unknown` when the billing records could not be read. */
export function toPrescription(request: RequestNode, people: Map<string, Raw>, payment: PaymentNode | null, dispenses: DispenseNode[]): Prescription {
  const coding = request.medicationCodeableConcept?.coding?.find((item) => item.system && item.code && MEDICINE_SYSTEMS.includes(item.system));
  const doctor = people.get(request.requester?.reference ?? "") ?? {};
  const dosage = request.dosageInstruction?.[0];
  const paid = payment ? paymentOf(request.id, payment) : { state: "unknown" as const, quantity: 0, unit: "" };
  return {
    id: request.id,
    name: conceptText(request.medicationCodeableConcept) || request.id,
    coding: coding?.system && coding.code ? { system: coding.system, code: coding.code, display: coding.display ?? "" } : null,
    dosage: [dosage?.text, dosage?.patientInstruction].filter(Boolean).join(". "),
    directions: dosage?.text ?? "",
    instruction: dosage?.patientInstruction ?? "",
    orderedAt: request.authoredOn ?? "",
    doctor: humanName(doctor.name) || request.requester?.display || "",
    requestedQuantity: number(request.dispenseRequest?.quantity?.value),
    requestedUnit: request.dispenseRequest?.quantity?.unit ?? "",
    payment: paid.state,
    quantity: paid.quantity,
    unit: paid.unit,
    encounterId: request.encounter?.reference?.startsWith("Encounter/") ? idOf(request.encounter.reference) : "",
    dispense: dispenseOf(request.id, dispenses),
  };
}

export const peopleOf = (included: unknown): Map<string, Raw> => new Map(asList(included).map((item) => [keyOf(asRecord(item)), asRecord(item) as Raw]));
