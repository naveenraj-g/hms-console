import type { Appointment } from "./booking/fhir";

/** A letter attached to a referral (a DocumentReference); opened through the patients file route, never by an address stored here. */
export interface ReferralLetter {
  id: string;
  title: string;
  contentType: string;
}

/** The referral an appointment is based on, read from its ServiceRequest. The referring doctor is kept as text inside it. */
export interface ReferralDetail {
  id: string;
  referrerName: string;
  specialty: string;
  clinic: string;
  reason: string;
  /** When the referral was recorded (an instant). */
  authoredOn: string;
  letters: ReferralLetter[];
}

/** What the appointment's quick view shows in "Details". */
export interface AppointmentDetail {
  appointment: Appointment;
  referral?: ReferralDetail;
}

/** One FHIR resource of the record, for the "FHIR JSON" tab: the appointment, its referral, each letter. */
export interface FhirResourceView {
  title: string;
  fhir: Record<string, unknown>;
}

/** The answer of the quick-view route. `fhir` is the appointment; `related` are the other resources it points to. */
export interface AppointmentViewData {
  entity: AppointmentDetail;
  fhir: Record<string, unknown>;
  related: FhirResourceView[];
}
