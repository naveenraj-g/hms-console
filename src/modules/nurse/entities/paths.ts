export const nursePaths = {
  outpatient: "/nurse/outpatient",
  visit: (id: string) => `/nurse/outpatient/${encodeURIComponent(id)}`,
  lifestyleTab: (id: string) => `/nurse/outpatient/${encodeURIComponent(id)}?tab=lifestyle`,
  addVitals: (id: string) => `/nurse/outpatient/${encodeURIComponent(id)}/vitals/new`,
  editVitals: (id: string, readingId: string) => `/nurse/outpatient/${encodeURIComponent(id)}/vitals/${encodeURIComponent(readingId)}`,
  addLifestyle: (id: string) => `/nurse/outpatient/${encodeURIComponent(id)}/lifestyle/new`,
  editLifestyle: (id: string, entryId: string) => `/nurse/outpatient/${encodeURIComponent(id)}/lifestyle/${encodeURIComponent(entryId)}`,
};
