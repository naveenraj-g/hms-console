import type { CodeableConcept } from "@/modules/shared/entities/fhir";
import type {
  ObservationDefinition,
  ObservationDefinitionRow,
} from "../../../entities/observation-definition";

const label = (concept?: CodeableConcept) =>
  concept?.coding[0]?.display || concept?.coding[0]?.code || concept?.text || "";

const codeLabel = (concept?: CodeableConcept) =>
  concept?.coding[0]?.code || concept?.text || concept?.coding[0]?.display || "";

/** An ObservationDefinition as a table row: plain strings and counts the UI renders directly. */
export function toObservationDefinitionRow(item: ObservationDefinition): ObservationDefinitionRow {
  return {
    id: item.id,
    name: item.preferredReportName || label(item.code) || item.id,
    code: codeLabel(item.code),
    category: label(item.categories[0]),
    dataTypes: item.permittedDataType.join(", "),
    unit: label(item.quantitativeDetails.unit) || label(item.quantitativeDetails.customaryUnit),
    intervalCount: item.qualifiedInterval.length,
    lastUpdated: item.lastUpdated ?? "",
  };
}
