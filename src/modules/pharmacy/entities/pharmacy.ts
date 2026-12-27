import { z } from "zod";
import { inDateRange, matchesList } from "@/modules/shared/entities/table/url-filters";
import { isFhirId } from "./pharmacy-patient";

/** A medicine's charge names the prescription it was made for by this identifier (system, then the MedicationRequest id as the value). The billing desk writes it. */
export const MEDICINE_CHARGE_SYSTEM = "urn:hms:charge-medicine";
/** A dispense names the prescription it answers by this identifier, so a prescription has one dispense. */
export const DISPENSE_SYSTEM = "urn:hms:dispense";

/** Where the payment is: nothing billed yet, billed but not paid, or paid. `unknown` when the billing records could not be read (treated as not paid). */
export type PaymentState = "not-billed" | "awaiting" | "paid" | "unknown";

/**
 * Where the pharmacy is with a prescription. `preparation`: the quantity is fixed and waits for billing and payment;
 * `completed`: handed over; `on-hold`: waiting (stock, a call to the doctor); `declined`: nothing can be given.
 */
export const DISPENSE_STATUSES = ["preparation", "completed", "on-hold", "declined"] as const;
export type DispenseStatus = (typeof DISPENSE_STATUSES)[number];
export const isDispenseStatus = (value: string): value is DispenseStatus => (DISPENSE_STATUSES as readonly string[]).includes(value);

/** What the pharmacist decided for a prescription (a MedicationDispense). */
export interface Dispense {
  id: string;
  status: DispenseStatus;
  /** How many units are given (0 when on hold or declined). */
  quantity: number;
  unit: string;
  /** Why less than asked, or why on hold or declined. */
  reason: string;
  /** When it was prepared, and when handed over (empty until then). */
  preparedAt: string;
  handedOverAt: string;
  /** Who prepared it, and who handed it over. */
  by: string;
}

/** One medicine the doctor prescribed, with its payment and, once the pharmacist decided, its dispense. */
export interface Prescription {
  id: string;
  /** The medicine as the doctor chose it. */
  name: string;
  /** The coding the prescription carries (RxNorm or SNOMED CT); empty when the doctor typed the name. */
  coding: { system: string; code: string; display: string } | null;
  /** The doctor's dose and instructions as written: the directions and the note for the patient in one line. */
  dosage: string;
  /** How to take it (dose, route, how often, when, for how long), and the doctor's separate note for the patient. */
  directions: string;
  instruction: string;
  orderedAt: string;
  doctor: string;
  payment: PaymentState;
  /** How many units the billing desk charged, and what a unit is; 0 when nothing is billed. It follows the dispense. */
  quantity: number;
  unit: string;
  /** The total the doctor asked for (worked out in the consultation form: dose x times x days), and its unit; 0 when the doctor gave none. */
  requestedQuantity: number;
  requestedUnit: string;
  /** The Encounter the prescription belongs to, when it says so (saved on the dispense). */
  encounterId: string;
  /** What the pharmacist decided; null until they prepare it. */
  dispense: Dispense | null;
}

const id = z.string().regex(/^[A-Za-z0-9\-.]{1,64}$/);

export const PREPARE_OUTCOMES = ["prepare", "hold", "decline"] as const;
export type PrepareOutcome = (typeof PREPARE_OUTCOMES)[number];

/** The pharmacist's decision: give a quantity, put it on hold, or decline. A hold or a decline needs its reason. */
export const PrepareSchema = z
  .object({
    patientId: id,
    requestId: id,
    outcome: z.enum(PREPARE_OUTCOMES),
    quantity: z.number().int("validation.invalidType").min(1, "validation.invalidType").max(1000, "validation.invalidType").optional(),
    reason: z.string().trim().max(300, "validation.invalidType"),
  })
  .superRefine((value, context) => {
    if (value.outcome === "prepare" && value.quantity === undefined) context.addIssue({ code: "custom", path: ["quantity"], message: "validation.required" });
    if (value.outcome !== "prepare" && !value.reason) context.addIssue({ code: "custom", path: ["reason"], message: "validation.required" });
  });
export type PrepareInput = z.infer<typeof PrepareSchema>;

/** Handing over a prepared and paid dispense. */
export const DispenseSchema = z.object({ patientId: id, requestId: id });
export type DispenseInput = z.infer<typeof DispenseSchema>;

export const pharmacyPaths = {
  list: "/pharmacy/patients",
  patient: (patientId: string) => `/pharmacy/patients/${encodeURIComponent(patientId)}`,
};

export { isFhirId };

/** Who a prescription paper is for. */
export interface PrescriptionPatient {
  name: string;
  /** The patient's number, gender and age in one line. */
  details: string;
}

/** The payment states and pharmacy decisions a prescription table can be filtered by (`not-prepared` is no dispense yet). */
export const PAYMENT_FILTER_STATES = ["not-billed", "awaiting", "paid"] as const;
export const DECISION_FILTERS = ["not-prepared", ...DISPENSE_STATUSES] as const;

/** The filters of the prescriptions table: read from the address by the server, which applies them before it sends the rows. */
export interface PrescriptionFilters {
  payment: string[];
  decision: string[];
  /** The "from~to" range the prescription was written in. */
  prescribed: string;
}

export function filterPrescriptions(prescriptions: Prescription[], filters: PrescriptionFilters): Prescription[] {
  return prescriptions.filter(
    (item) => matchesList(item.payment, filters.payment) && matchesList(item.dispense?.status ?? "not-prepared", filters.decision) && inDateRange(item.orderedAt, filters.prescribed),
  );
}
