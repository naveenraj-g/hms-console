/** Where the appointment screens live (the front office app). */
const BASE = "/front-office/appointments";

export const appointmentPaths = {
  /** Every appointment. */
  list: BASE,
  /** Choose the patient to book for, then the booking screen. */
  choose: `${BASE}/new`,
  patient: (id: string) => `${BASE}/${id}`,
  book: (id: string) => `${BASE}/${id}/book`,
} as const;
