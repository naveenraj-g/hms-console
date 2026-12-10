/** Where the appointment screens live (the front office app). */
const BASE = "/front-office/appointments";

export const appointmentPaths = {
  /** Every appointment. */
  list: BASE,
  /** Choose the patient to book for, then the booking screen. */
  choose: `${BASE}/new`,
  patient: (id: string) => `${BASE}/${id}`,
  /** The walk-in screen: choose the doctor and book, nothing else. */
  book: (id: string) => `${BASE}/${id}/book`,
  /** The backup screen with schedules, free days and times. Not linked. */
  bookScheduled: (id: string) => `${BASE}/${id}/book/scheduled`,
} as const;
