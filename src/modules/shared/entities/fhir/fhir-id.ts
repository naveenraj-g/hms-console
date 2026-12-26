/** What a FHIR resource `id` looks like; checked before an id goes into a request, a page address or a query. */
export const FHIR_ID = /^[A-Za-z0-9\-.]{1,64}$/;
