/**
 * GraphQL selections for the FHIR datatypes, to compose into a resource's documents. The gateway speaks
 * FHIR R4 JSON, so these are FHIR element names. Using the same selection everywhere keeps what every
 * resource reads (and the node schemas in nodes.ts) in step.
 */
export const PERIOD = "start end";
export const CODEABLE_CONCEPT = "coding { system code display } text";
export const IDENTIFIER = `use type { ${CODEABLE_CONCEPT} } system value period { ${PERIOD} }`;
export const CONTACT_POINT = `system value use rank period { ${PERIOD} }`;
export const ADDRESS = `use type text line city district state postalCode country period { ${PERIOD} }`;
export const HUMAN_NAME = `use text family given prefix suffix period { ${PERIOD} }`;
export const REFERENCE = "reference display";
/**
 * What the FHIR server stamps on every resource (`meta`): version, last change, and its own extensions (the owning
 * organisation `org-id`, `created-by`, `updated-by`, `created-at`). Selected for the single-record read, so the
 * quick view's FHIR JSON tab shows the record as the server holds it.
 */
export const META = "versionId lastUpdated extension { url valueString valueDateTime }";
