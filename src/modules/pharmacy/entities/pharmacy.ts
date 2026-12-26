import { z } from "zod";
import { isFhirId } from "./pharmacy-patient";

/** A medicine's charge names the prescription it was made for by this identifier (system, then the MedicationRequest id as the value). The billing desk writes it. */
export const MEDICINE_CHARGE_SYSTEM = "urn:hms:charge-medicine";
/** A dispense names the prescription it answers by this identifier, so a prescription is handed over once. */
export const DISPENSE_SYSTEM = "urn:hms:dispense";

/** Where the payment is: nothing billed yet, billed but not paid, or paid. `unknown` when the billing records could not be read (treated as not paid). */
export type PaymentState = "not-billed" | "awaiting" | "paid" | "unknown";

/** The medicines were handed over to the patient. */
export interface Dispense {
  id: string;
  /** When they were handed over. */
  at: string;
  /** Who handed them over. */
  by: string;
  quantity: number;
  unit: string;
}

/** One medicine the doctor prescribed, with its payment and, once done, its dispense. */
export interface Prescription {
  id: string;
  /** The medicine as the doctor chose it. */
  name: string;
  /** The coding the prescription carries (RxNorm or SNOMED CT); empty when the doctor typed the name. */
  coding: { system: string; code: string; display: string } | null;
  /** The doctor's dose and instructions as written. */
  dosage: string;
  orderedAt: string;
  doctor: string;
  payment: PaymentState;
  /** How many units the billing desk charged, and what a unit is; 0 when nothing is billed. This is what is handed over. */
  quantity: number;
  unit: string;
  /** The Encounter the prescription belongs to, when it says so (saved on the dispense). */
  encounterId: string;
  dispensed: Dispense | null;
}

const id = z.string().regex(/^[A-Za-z0-9\-.]{1,64}$/);
export const DispenseSchema = z.object({ patientId: id, requestId: id });
export type DispenseInput = z.infer<typeof DispenseSchema>;

export const pharmacyPaths = {
  list: "/pharmacy/patients",
  patient: (patientId: string) => `/pharmacy/patients/${encodeURIComponent(patientId)}`,
};

export { isFhirId };
