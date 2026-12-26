import type { CodeableConcept } from "@/modules/shared/entities/fhir";
import type { ActivityDefinition, ActivityDefinitionRow } from "../../../entities/activity-definition";

const codeLabel = (concept?: CodeableConcept) =>
  concept?.coding[0]?.code || concept?.text || concept?.coding[0]?.display || "";

/** An ActivityDefinition as a table row: plain strings and counts the UI renders directly. */
export function toActivityDefinitionRow(item: ActivityDefinition): ActivityDefinitionRow {
  return {
    id: item.id,
    title: item.title || item.name || codeLabel(item.code) || item.id,
    code: codeLabel(item.code),
    kind: item.kind,
    status: item.status,
    specimenCount: item.specimenRequirement.length,
    observationCount: item.observationResultRequirement.length,
    lastUpdated: item.lastUpdated ?? "",
  };
}
