/**
 * The kinds of record a reference field can point at, and the GET route that searches each one
 * (`?q=` answers `{ items: [{ reference, name }] }`). A field offers the kinds FHIR allows for it.
 */
export const REFERENCE_TARGETS = {
  Organization: "/api/administration/organizations/search",
  Location: "/api/administration/locations/search",
  HealthcareService: "/api/administration/healthcare-services/search",
  Endpoint: "/api/administration/endpoints/search",
  Practitioner: "/api/administration/practitioners/search",
  PractitionerRole: "/api/administration/practitioner-roles/search",
  CareTeam: "/api/administration/care-teams/search",
  Medication: "/api/administration/medications/search",
  DeviceDefinition: "/api/administration/device-definitions/search",
  Patient: "/api/patients/patients/search",
} as const;

export type ReferenceTargetType = keyof typeof REFERENCE_TARGETS;

export const isReferenceTargetType = (value: string): value is ReferenceTargetType =>
  Object.hasOwn(REFERENCE_TARGETS, value);

/** The kind of record a reference names ("Practitioner/12" is "Practitioner"), or "" when it names none we can search. */
export function referenceTypeOf(reference: string): ReferenceTargetType | "" {
  const type = reference.split("/")[0] ?? "";
  return isReferenceTargetType(type) ? type : "";
}
