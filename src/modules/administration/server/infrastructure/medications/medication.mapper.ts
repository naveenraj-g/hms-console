import type { CodeableConcept } from "@/modules/shared/entities/fhir";
import {
  codeableConceptFromFhir,
  identifierFromFhir,
} from "@/modules/shared/server/fhir/mappers";
import type { Medication } from "../../../entities/medication";
import type { ListMedicationsQuery } from "../../domain/medications.service";
import type { MedicationNode } from "./medication.documents";

/** FHIR R4 Medication -> our Medication. All FHIR knowledge lives here. */

const quantityText = (q?: { value?: number | string | null; unit?: string | null } | null) =>
  q?.value !== undefined && q?.value !== null ? `${q.value}${q.unit ? ` ${q.unit}` : ""}` : "";

const conceptLabel = (concept: CodeableConcept) =>
  concept.text || concept.coding[0]?.display || concept.coding[0]?.code || "";

export function toMedication(node: MedicationNode): Medication {
  return {
    id: node.id,
    lastUpdated: node.meta?.lastUpdated ?? undefined,
    status: node.status ?? "",
    code: codeableConceptFromFhir(node.code),
    form: codeableConceptFromFhir(node.form),
    manufacturer: { reference: node.manufacturer?.reference ?? "", display: node.manufacturer?.display ?? "" },
    identifier: (node.identifier ?? []).map(identifierFromFhir),
    ingredients: (node.ingredient ?? []).map((ingredient) => {
      const numerator = quantityText(ingredient.strength?.numerator);
      const denominator = quantityText(ingredient.strength?.denominator);
      return {
        item:
          conceptLabel(codeableConceptFromFhir(ingredient.itemCodeableConcept)) ||
          ingredient.itemReference?.display ||
          ingredient.itemReference?.reference ||
          "",
        isActive: ingredient.isActive ?? true,
        strength: numerator ? (denominator ? `${numerator} / ${denominator}` : numerator) : "",
      };
    }),
    batch: { lotNumber: node.batch?.lotNumber ?? "", expirationDate: node.batch?.expirationDate ?? "" },
  };
}

export function toFhirSort(sort: ListMedicationsQuery["sort"]): string {
  return sort && !sort.desc ? "_lastUpdated" : "-_lastUpdated";
}
