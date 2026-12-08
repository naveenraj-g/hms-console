/** Where the appointment screens live (the front office app). */
const BASE = "/front-office/appointments";

export const appointmentPaths = {
  /** The patients, to choose whose appointments to look at. */
  list: BASE,
  patient: (id: string) => `${BASE}/${id}`,
  book: (id: string) => `${BASE}/${id}/book`,
} as const;
