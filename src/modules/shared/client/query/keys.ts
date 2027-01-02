/** Query-key factories, one per area, so every key is built in one place and invalidation is predictable. */
export const terminologyKeys = {
  all: ["terminology"] as const,
  field: (resource: string, field: string, q: string) => ["terminology", "field", resource, field, q] as const,
  /** The clinic's whole list of orderable tests and scans (small, so it is read once and filtered on screen). */
  orderable: () => ["terminology", "orderable"] as const,
  /** The clinic's whole list of medicines (small, so it is read once and filtered on screen). */
  medications: () => ["terminology", "medications"] as const,
};

export const referenceKeys = {
  all: ["reference"] as const,
  search: (endpoint: string, q: string, params?: Record<string, string>) => ["reference", endpoint, q, params ?? {}] as const,
};

export const quickViewKeys = {
  all: ["quick-view"] as const,
  record: (endpoint: string) => ["quick-view", endpoint] as const,
};

export const hierarchyKeys = {
  all: ["hierarchy"] as const,
  /** One record with its place in the tree (`.../<id>/context`). */
  context: (endpoint: string, id: string) => ["hierarchy", "context", endpoint, id] as const,
};

export const stayKeys = {
  all: ["stay"] as const,
  /** The clinic's wards, rooms and beds (small, so they are read once and filtered on screen). */
  places: () => ["stay", "places"] as const,
};

/** The nurse's inpatient pages. */
export const nurseKeys = {
  all: ["nurse"] as const,
  /** One stay's medication chart for one chart day. */
  medicines: (stayId: string, day: string) => ["nurse", "medicines", stayId, day] as const,
};

/** The doctor's inpatient chart: what the nurses recorded for a stay, read only. */
export const practitionerKeys = {
  all: ["practitioner"] as const,
  /** One stay's nursing rounds for one chart day. */
  stayNursing: (stayId: string, day: string) => ["practitioner", "stay-nursing", stayId, day] as const,
  /** One stay's medication chart (doses due and given, the pharmacy's answer) for one chart day. */
  stayMedicines: (stayId: string, day: string) => ["practitioner", "stay-medicines", stayId, day] as const,
};
