import type { CodeableConcept } from "@/modules/shared/entities/fhir";
import type { SpecimenDefinition, SpecimenDefinitionRow } from "../../../entities/specimen-definition";

const label = (concept?: CodeableConcept) =>
  concept?.text || concept?.coding[0]?.display || concept?.coding[0]?.code || "";

/** A SpecimenDefinition as a table row: plain strings and counts the UI renders directly. */
export function toSpecimenDefinitionRow(item: SpecimenDefinition): SpecimenDefinitionRow {
  const preferred = item.typeTested.find((t) => t.preference === "preferred") ?? item.typeTested[0];
  return {
    id: item.id,
    name: label(item.typeCollected) || item.identifier.value || item.id,
    timeAspect: item.timeAspect,
    collection: label(item.collection[0]),
    container: label(preferred?.container.type) || label(preferred?.container.cap),
    testedCount: item.typeTested.length,
    lastUpdated: item.lastUpdated ?? "",
  };
}

