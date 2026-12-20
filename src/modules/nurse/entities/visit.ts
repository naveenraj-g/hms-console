/** Appointment statuses a nurse sees: waiting for the nurse or the doctor (booked, arrived) and already seen (fulfilled). */
export const NURSE_VISIT_STATUSES = ["arrived", "booked", "fulfilled"] as const;
export type NurseVisitStatus = (typeof NURSE_VISIT_STATUSES)[number];

/** One outpatient appointment as the nurse's list and vitals page need it. */
export interface NurseVisit {
  /** The Appointment's id. */
  id: string;
  status: NurseVisitStatus;
  /** ISO instant: for a walk-in, when the patient was booked in. */
  start: string;
  reason: string;
  /** The doctor's name ("" when the appointment names none). */
  doctor: string;
  patient: {
    id: string;
    name: string;
    /** The patient's ID (medical record number); "" when there is none. */
    identifier: string;
    gender: string;
    /** Age in years; absent when the birth date is not known. */
    age?: number;
  };
}

/** Today's visits and the clinic's date now (YYYY-MM-DD). */
export interface TodaysVisits {
  visits: NurseVisit[];
  today: string;
}
