export const nursePaths = {
  outpatient: "/nurse/outpatient",
  visit: (id: string) => `/nurse/outpatient/${encodeURIComponent(id)}`,
  lifestyleTab: (id: string) => `/nurse/outpatient/${encodeURIComponent(id)}?tab=lifestyle`,
  addVitals: (id: string) => `/nurse/outpatient/${encodeURIComponent(id)}/vitals/new`,
  editVitals: (id: string, readingId: string) => `/nurse/outpatient/${encodeURIComponent(id)}/vitals/${encodeURIComponent(readingId)}`,
  addLifestyle: (id: string) => `/nurse/outpatient/${encodeURIComponent(id)}/lifestyle/new`,
  editLifestyle: (id: string, entryId: string) => `/nurse/outpatient/${encodeURIComponent(id)}/lifestyle/${encodeURIComponent(entryId)}`,
  stays: "/nurse/inpatient",
  stay: (id: string, where: StayWhere = {}) => `/nurse/inpatient/${encodeURIComponent(id)}${query(where)}`,
  addRound: (id: string, where: StayWhere = {}) => `/nurse/inpatient/${encodeURIComponent(id)}/rounds/new${query(where)}`,
  editRound: (id: string, roundId: string, where: StayWhere = {}) => `/nurse/inpatient/${encodeURIComponent(id)}/rounds/${encodeURIComponent(roundId)}${query(where)}`,
};

/** Where on a stay's chart the nurse is: the chart day, the open tab, and for the form which part of it. */
export interface StayWhere {
  day?: string;
  tab?: string;
  mode?: string;
}

function query(where: StayWhere): string {
  const params = new URLSearchParams();
  for (const [name, value] of Object.entries(where)) if (value) params.set(name, value);
  const text = params.toString();
  return text ? `?${text}` : "";
}
