export const inpatientPaths = {
  admissions: "/inpatient/admissions",
  patient: (id: string) => `/inpatient/admissions/${encodeURIComponent(id)}`,
  beds: "/inpatient/beds",
};
