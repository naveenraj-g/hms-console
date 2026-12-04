/**
 * Where this module's screens live (the front office app, `/front-office`). One place, so a screen never builds
 * a path by hand and the app can move without a search through the code.
 */
const BASE = "/front-office";

export const patientPaths = {
  list: `${BASE}/patients`,
  create: `${BASE}/patients/new`,
  view: (id: string) => `${BASE}/patients/${id}`,
  edit: (id: string) => `${BASE}/patients/${id}/edit`,
  records: (id: string) => `${BASE}/patients/${id}/records`,
} as const;

export const medicalRecordPaths = {
  list: `${BASE}/medical-records`,
  /** `patient` is a link such as "Patient/12"; without it the page first asks which patient. */
  upload: (patient?: string) => (patient ? `${BASE}/medical-records/upload?patient=${encodeURIComponent(patient)}` : `${BASE}/medical-records/upload`),
} as const;
