/** Query-key factories, one per area, so every key is built in one place and invalidation is predictable. */
export const terminologyKeys = {
  all: ["terminology"] as const,
  field: (resource: string, field: string, q: string) => ["terminology", "field", resource, field, q] as const,
};

export const referenceKeys = {
  all: ["reference"] as const,
  search: (endpoint: string, q: string) => ["reference", endpoint, q] as const,
};

export const quickViewKeys = {
  all: ["quick-view"] as const,
  record: (endpoint: string) => ["quick-view", endpoint] as const,
};
