import type { Actor } from "@/modules/shared/entities/auth/actor";
import type { Admission, AdmissionInput } from "@/modules/shared/entities/admission";
import type { Doctor } from "./visits.service";

/** What the doctor asks for from the consultation screen. */
export interface AdmissionRequest extends Omit<AdmissionInput, "mode" | "appointmentId"> {
  appointmentId: string;
  doctor: Doctor;
}

/** The doctor's request to admit a patient (the "port"): a planned inpatient Encounter in the patient record. */
export interface AdmissionsService {
  /** Writes the planned inpatient Encounter and returns its id. */
  request(actor: Actor, request: AdmissionRequest): Promise<string>;
  /** The inpatient stays this doctor asked for, newest first. */
  listMine(actor: Actor, doctorId: string): Promise<Admission[]>;
  /** One stay, only when this doctor asked for it. */
  findMine(actor: Actor, doctorId: string, id: string): Promise<Admission | null>;
  /** The patient's inpatient stay that is open now (asked for, or in the hospital), or null when there is none. */
  openStay(actor: Actor, patientId: string): Promise<{ status: "planned" | "in-progress" } | null>;
}
