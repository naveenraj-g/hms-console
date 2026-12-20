export const nursePaths = {
  outpatient: "/nurse/outpatient",
  visit: (id: string) => `/nurse/outpatient/${encodeURIComponent(id)}`,
  addVitals: (id: string) => `/nurse/outpatient/${encodeURIComponent(id)}/vitals/new`,
  editVitals: (id: string, readingId: string) => `/nurse/outpatient/${encodeURIComponent(id)}/vitals/${encodeURIComponent(readingId)}`,
};
