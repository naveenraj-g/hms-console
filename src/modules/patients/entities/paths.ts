/**
 * Where this module's screens live (the front office app, `/front-office`). One place, so a screen never builds
 * a path by hand and the app can move without a search through the code.
 */
const BASE = "/front-office";

export const patientPaths = {
  list: `${BASE}/patients`,
  create: `${BASE}/patients/new`,
  /** The complete FHIR form and the pasted FHIR JSON. */
  createDetailed: `${BASE}/patients/new/fhir`,
  view: (id: string) => `${BASE}/patients/${id}`,
  edit: (id: string) => `${BASE}/patients/${id}/edit`,
  records: (id: string) => `${BASE}/patients/${id}/records`,
  /** The booking screen of the appointments area, opened with this patient already chosen. */
  bookAppointment: (id: string) => `${BASE}/appointments/${id}/book`,
} as const;

export const medicalRecordPaths = {
  /** The patients, to choose whose records to look at. */
  list: `${BASE}/medical-records`,
  patient: (id: string) => `${BASE}/medical-records/${id}`,
  upload: (id: string) => `${BASE}/medical-records/${id}/upload`,
} as const;

/** An id taken from the address is untrusted: this is the shape a FHIR id can have. */
export const isPatientId = (id: string) => /^[A-Za-z0-9\-.]{1,64}$/.test(id);
