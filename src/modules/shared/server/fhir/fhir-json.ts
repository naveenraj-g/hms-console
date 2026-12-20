import { stripNulls } from "@/modules/shared/entities/fhir";

/**
 * A gateway node as a FHIR resource: GraphQL answers `null` for what is missing, which FHIR JSON never has, so
 * those are removed, and `resourceType` (which GraphQL does not return) is added first.
 */
export function toFhirJson(resourceType: string, node: unknown): Record<string, unknown> {
  return { resourceType, ...(stripNulls(node) as Record<string, unknown>) };
}

/** Small readers for raw FHIR JSON (the resources the gateway returns under `included`), which is untyped. */
export type Raw = Record<string, unknown>;

export const asRecord = (value: unknown): Raw => (value && typeof value === "object" && !Array.isArray(value) ? (value as Raw) : {});
export const asList = (value: unknown): unknown[] => (Array.isArray(value) ? value : []);
export const asText = (value: unknown): string => (typeof value === "string" ? value : "");

/** A CodeableConcept's text, else its first coding's display or code. */
export function conceptText(value: unknown): string {
  const concept = asRecord(value);
  const coding = asRecord(asList(concept.coding)[0]);
  return asText(concept.text) || asText(coding.display) || asText(coding.code);
}

/** A person's name: the `text`, else prefix, given and family names put together. */
export function humanName(value: unknown): string {
  const name = asRecord(asList(value)[0]);
  const joined = [...asList(name.prefix), ...asList(name.given), name.family].map(asText).filter(Boolean).join(" ");
  return asText(name.text) || joined;
}

/** `Type/id` of a resource, for matching references. */
export const keyOf = (resource: Raw): string => `${asText(resource.resourceType)}/${asText(resource.id)}`;

/**
 * The patient's ID as people use it: the medical record number (the identifier typed MR, v2-0203), else the first
 * identifier that has a value. "" when the patient has none.
 */
export function patientIdentifier(patient: Raw): string {
  const identifiers = asList(patient.identifier).map(asRecord);
  const mr = identifiers.find((item) => asList(asRecord(item.type).coding).some((coding) => asText(asRecord(coding).code) === "MR") && asText(item.value));
  return asText((mr ?? identifiers.find((item) => asText(item.value)))?.value);
}
