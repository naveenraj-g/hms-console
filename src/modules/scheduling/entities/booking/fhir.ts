/**
 * The parts of FHIR R4 the booking screens use, in the FHIR server's own shape, so the sample data below can be
 * replaced by gateway reads without changing what the screens understand.
 */
export interface Coding {
  system?: string;
  code?: string;
  display?: string;
}
export interface CodeableConcept {
  coding?: Coding[];
  text?: string;
}
export interface Reference {
  reference: string;
  display?: string;
  /** The target's business identifier (here the patient's medical record number). */
  identifier?: { value: string };
}

export interface Practitioner {
  resourceType: "Practitioner";
  id: string;
  active: boolean;
  name: { prefix?: string[]; given: string[]; family: string; text: string }[];
  gender: "male" | "female";
  qualification: { code: CodeableConcept; period: { start: string } }[];
  communication: CodeableConcept[];
}

export interface Location {
  resourceType: "Location";
  id: string;
  status: "active";
  name: string;
}

export type DayOfWeek = "mon" | "tue" | "wed" | "thu" | "fri" | "sat" | "sun";

export interface PractitionerRole {
  resourceType: "PractitionerRole";
  id: string;
  active: boolean;
  practitioner: Reference;
  specialty: CodeableConcept[];
  location: Reference[];
  availableTime: { daysOfWeek: DayOfWeek[]; availableStartTime: string; availableEndTime: string }[];
}

export interface Schedule {
  resourceType: "Schedule";
  id: string;
  active: boolean;
  serviceCategory: CodeableConcept[];
  specialty: CodeableConcept[];
  actor: Reference[];
  planningHorizon: { start: string; end: string };
}

export interface Slot {
  resourceType: "Slot";
  id: string;
  schedule: Reference;
  status: "free" | "busy";
  start: string;
  end: string;
}

export type AppointmentStatus = "arrived" | "booked" | "fulfilled" | "cancelled";

export interface Appointment {
  resourceType: "Appointment";
  id: string;
  status: AppointmentStatus;
  serviceCategory?: CodeableConcept[];
  specialty?: CodeableConcept[];
  appointmentType?: CodeableConcept;
  reasonCode?: CodeableConcept[];
  /** FHIR R4 spells it with one "l". */
  cancelationReason?: CodeableConcept;
  start: string;
  end: string;
  /** Left out for a walk-in: nobody knows how long the visit will take. */
  minutesDuration?: number;
  /** Left out for a walk-in: there is no slot. */
  slot?: Reference[];
  created: string;
  /** The referral this visit is for (a ServiceRequest); `display` is the referring doctor's name. */
  basedOn?: Reference[];
  participant: { actor: Reference; required: "required"; status: "accepted" }[];
}
