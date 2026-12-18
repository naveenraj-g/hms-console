/**
 * Where this module's screens live. The front office app and administration show the same patient screens, so the
 * paths are built per area. One place, so a screen never builds a path by hand.
 */
const BASE = "/front-office";

const pathsIn = (base: string) => ({
  list: `${base}/patients`,
  create: `${base}/patients/new`,
  view: (id: string) => `${base}/patients/${id}`,
  edit: (id: string) => `${base}/patients/${id}/edit`,
  records: (id: string) => `${base}/patients/${id}/records`,
});

/** `records` exists in the front office only; administration has no records tab. */
export const patientPathsIn = { frontOffice: pathsIn(BASE), administration: pathsIn("/administration") };
export type PatientArea = keyof typeof patientPathsIn;

export const patientPaths = {
  ...patientPathsIn.frontOffice,
  /** The complete FHIR form and the pasted FHIR JSON. */
  createDetailed: `${BASE}/patients/new/fhir`,
  /** The booking screen of the appointments area, opened with this patient already chosen. */
  bookAppointment: (id: string) => `${BASE}/appointments/${id}/book`,
};

export const medicalRecordPaths = {
  /** The patients, to choose whose records to look at. */
  list: `${BASE}/past-records`,
  patient: (id: string) => `${BASE}/past-records/${id}`,
  upload: (id: string) => `${BASE}/past-records/${id}/upload`,
} as const;

/** An id taken from the address is untrusted: this is the shape a FHIR id can have. */
export const isPatientId = (id: string) => /^[A-Za-z0-9\-.]{1,64}$/.test(id);
