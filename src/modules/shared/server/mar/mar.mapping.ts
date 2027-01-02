import { clinicLocalToInstant } from "@/modules/shared/entities/datetime";
import type { ReadingPerson } from "@/modules/shared/entities/vitals";
import { DISPENSE_STATUSES, NOT_GIVEN_REASONS, NOT_GIVEN_TEXT, type DispenseStatus, type MarDispense, type MarOrder, type MarRecord, type NotGivenReason } from "@/modules/shared/entities/mar";
import type { AdministrationNode, DispenseNode, RequestNode } from "./mar.documents";

export const MAR_SYSTEM = "urn:hms:mar";
/** The pharmacy's identifier on a dispense: the MedicationRequest it answers (the pharmacy module writes it; kept in step by hand). */
export const DISPENSE_SYSTEM = "urn:hms:dispense";
/** The identifier the HMS server puts on every medicine of the doctor's note (its value is the note item's key). */
export const NOTE_ITEM_SYSTEM = "urn:hms:consultation-note-item";

/** The pharmacy's dispense of each medicine, by MedicationRequest id. A medicine with none has not been dispensed. */
export function dispensesOf(nodes: DispenseNode[]): Record<string, MarDispense> {
  const found: Record<string, MarDispense> = {};
  for (const node of nodes) {
    const requestId = node.identifier?.find((identifier) => identifier.system === DISPENSE_SYSTEM)?.value;
    if (!requestId || !(DISPENSE_STATUSES as readonly string[]).includes(node.status)) continue;
    const quantity = node.quantity?.value === null || node.quantity?.value === undefined ? "" : `${node.quantity.value}${node.quantity.unit ? ` ${node.quantity.unit}` : ""}`;
    found[requestId] = { id: node.id, status: node.status as DispenseStatus, quantity, handedOverAt: node.whenHandedOver ?? "", reason: node.statusReasonCodeableConcept?.text ?? node.note?.[0]?.text ?? "" };
  }
  return found;
}

const text = (value: number | string | null | undefined): string => (value === null || value === undefined ? "" : String(value));

/** A stay medicine as the chart needs it. */
export function orderOf(node: RequestNode): MarOrder {
  const dosage = node.dosageInstruction?.[0];
  const repeat = dosage?.timing?.repeat;
  const dose = dosage?.doseAndRate?.[0]?.doseQuantity;
  const doseValue = dose?.value === null || dose?.value === undefined || dose.value === "" ? null : Number(dose.value);
  const route = dosage?.route;
  return {
    id: node.id,
    key: node.identifier?.find((identifier) => identifier.system === NOTE_ITEM_SYSTEM)?.value ?? "",
    name: node.medicationCodeableConcept?.text || node.medicationCodeableConcept?.coding?.[0]?.display || "",
    dose: doseValue === null || !Number.isFinite(doseValue) ? "" : `${doseValue}${dose?.unit ? ` ${dose.unit}` : ""}`,
    doseValue: doseValue !== null && Number.isFinite(doseValue) ? doseValue : null,
    doseUnit: dose?.unit ?? "",
    route: route?.text || route?.coding?.[0]?.display || "",
    directions: dosage?.text ?? "",
    instruction: dosage?.patientInstruction ?? "",
    status: node.status,
    start: repeat?.boundsPeriod?.start ?? "",
    end: repeat?.boundsPeriod?.end ?? "",
    frequency: repeat?.frequency ?? 0,
    period: Number(repeat?.period ?? 1) || 1,
    periodUnit: repeat?.periodUnit ?? "",
    when: repeat?.when ?? [],
    asNeeded: Boolean(dosage?.asNeededBoolean),
  };
}

const reasonCode = (value: string): NotGivenReason | null => (NOT_GIVEN_REASONS as readonly string[]).includes(value) ? (value as NotGivenReason) : null;

/** The identifier value of a dose: the order and the due time (or a made-up id for a dose outside the schedule). */
export const doseIdentifier = (requestId: string, slot: string, adHocId: string): string => `${requestId}:${slot === "" ? `adhoc-${adHocId}` : slot}`;

/** A recorded dose; null when it is not ours, or was withdrawn, or is neither given nor not done. */
export function recordOf(node: AdministrationNode): MarRecord | null {
  if (node.status !== "completed" && node.status !== "not-done") return null;
  const found = node.identifier?.find((identifier) => identifier.system === MAR_SYSTEM)?.value ?? "";
  const [requestId = "", part = ""] = found.split(":");
  if (!requestId) return null;
  const actor = node.performer?.find((item) => item.actor?.reference)?.actor;
  const by: ReadingPerson | null = actor?.reference ? { name: actor.display ?? "", references: [actor.reference] } : null;
  const rate = node.dosage?.rateQuantity;
  return {
    id: node.id,
    requestId,
    slot: /^\d{12}$/.test(part) ? part : "",
    outcome: node.status === "completed" ? "given" : "not-given",
    at: node.effectiveDateTime ?? "",
    reason: node.statusReason?.[0]?.text ?? "",
    remark: node.note?.[0]?.text ?? "",
    // Every record this one points at, to show what it is linked to.
    references: [node.subject?.reference, node.context?.reference, node.request?.reference, ...(node.supportingInformation ?? []).map((item) => item.reference)].filter((reference): reference is string => Boolean(reference)),
    rate: rate?.value === null || rate?.value === undefined ? "" : `${text(rate.value)}${rate.unit ? ` ${rate.unit}` : ""}`,
    by,
  };
}

/** The instant a slot key means ("202612310800" = 8 AM that day, clinic time). */
export const slotInstant = (key: string): string => clinicLocalToInstant(`${key.slice(0, 4)}-${key.slice(4, 6)}-${key.slice(6, 8)}T${key.slice(8, 10)}:${key.slice(10, 12)}`);

export interface NewAdministration {
  order: MarOrder;
  stayId: string;
  patientId: string;
  identifier: string;
  /** The pharmacy's dispense of this medicine, when there is one: named on the record as supporting information. */
  dispenseId: string;
  outcome: "given" | "not-given";
  at: string;
  reason: string;
  rate: string;
  remark: string;
  performer: { reference: string; display?: string };
}

/** The MedicationAdministration to write: what was ordered (name, dose, route) and what happened. */
export function newAdministration(input: NewAdministration): Record<string, unknown> {
  const { order } = input;
  const reason = reasonCode(input.reason);
  const dosage = {
    ...(order.directions ? { text: order.directions } : {}),
    ...(order.route ? { route: { text: order.route } } : {}),
    ...(order.doseValue !== null && input.outcome === "given" ? { dose: { value: order.doseValue, ...(order.doseUnit ? { unit: order.doseUnit } : {}) } } : {}),
    ...(input.rate !== "" && input.outcome === "given" ? { rateQuantity: { value: Number(input.rate), unit: "ml/h" } } : {}),
  };
  return {
    resourceType: "MedicationAdministration",
    identifier: [{ system: MAR_SYSTEM, value: input.identifier }],
    status: input.outcome === "given" ? "completed" : "not-done",
    ...(input.outcome === "not-given" && reason ? { statusReason: [{ text: NOT_GIVEN_TEXT[reason] }] } : {}),
    category: { text: "Inpatient" },
    medicationCodeableConcept: { text: order.name },
    subject: { reference: `Patient/${input.patientId}` },
    context: { reference: `Encounter/${input.stayId}` },
    effectiveDateTime: input.at,
    performer: [{ actor: { reference: input.performer.reference, ...(input.performer.display ? { display: input.performer.display } : {}) } }],
    request: { reference: `MedicationRequest/${order.id}` },
    ...(input.dispenseId !== "" ? { supportingInformation: [{ reference: `MedicationDispense/${input.dispenseId}` }] } : {}),
    // FHIR (mad-1): a dosage must hold a dose or a rate, so a dose not given (nothing was given) carries none.
    ...("dose" in dosage || "rateQuantity" in dosage ? { dosage } : {}),
    ...(input.remark !== "" ? { note: [{ text: input.remark }] } : {}),
  };
}
