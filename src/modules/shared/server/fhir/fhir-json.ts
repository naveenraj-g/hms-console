import { stripNulls } from "@/modules/shared/entities/fhir";

/**
 * A gateway node as a FHIR resource: GraphQL answers `null` for what is missing, which FHIR JSON never has, so
 * those are removed, and `resourceType` (which GraphQL does not return) is added first.
 */
export function toFhirJson(resourceType: string, node: unknown): Record<string, unknown> {
  return { resourceType, ...(stripNulls(node) as Record<string, unknown>) };
}
