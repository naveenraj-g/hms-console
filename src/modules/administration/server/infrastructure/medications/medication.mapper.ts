import { compact, stripNulls } from "@/modules/shared/entities/fhir";
import {
  codeableConceptFromFhir,
  codeableConceptToFhir,
  identifierFromFhir,
  identifierToFhir,
  listToFhir,
} from "@/modules/shared/server/fhir/mappers";
import {
  isMedicationStatus,
  type Medication,
  type MedicationRatioForm,
  type TMedicationForm,
} from "../../../entities/medication";
import type { ListMedicationsQuery } from "../../domain/medications.service";
import type { MedicationNode } from "./medication.documents";

/** FHIR R4 Medication <-> our Medication. All FHIR knowledge lives here. */

const quantityToFhir = (value: string, unit: string): Record<string, unknown> | undefined => {
  const num = value !== "" ? Number(value) : undefined;
  return compact({
    value: num !== undefined && Number.isFinite(num) ? num : undefined,
    unit: unit || undefined,
  });
};

const ratioToFhir = (
  numValue: string,
  numUnit: string,
  denValue: string,
  denUnit: string,
): Record<string, unknown> | undefined =>
  compact({
    numerator: quantityToFhir(numValue, numUnit),
    denominator: quantityToFhir(denValue, denUnit),
  });

const ratioFromFhir = (
  r?: {
    numerator?: { value?: number | string | null; unit?: string | null } | null;
    denominator?: { value?: number | string | null; unit?: string | null } | null;
  } | null,
): MedicationRatioForm => ({
  numeratorValue:
    r?.numerator?.value !== undefined && r?.numerator?.value !== null ? String(r.numerator.value) : "",
  numeratorUnit: r?.numerator?.unit ?? "",
  denominatorValue:
    r?.denominator?.value !== undefined && r?.denominator?.value !== null ? String(r.denominator.value) : "",
  denominatorUnit: r?.denominator?.unit ?? "",
});

export function toMedication(raw: MedicationNode): Medication {
  const node = stripNulls(raw);
  const amount = ratioFromFhir(node.amount);
  return {
    id: node.id,
    lastUpdated: node.meta?.lastUpdated ?? undefined,
    status: node.status && isMedicationStatus(node.status) ? node.status : "",
    code: codeableConceptFromFhir(node.code),
    form: codeableConceptFromFhir(node.form),
    manufacturer: { reference: node.manufacturer?.reference ?? "", display: node.manufacturer?.display ?? "" },
    amount,
    identifier: (node.identifier ?? []).map(identifierFromFhir),
    ingredients: (node.ingredient ?? []).map((ingredient) => {
      const strength = ratioFromFhir(ingredient.strength);
      return {
        itemCodeableConcept: codeableConceptFromFhir(ingredient.itemCodeableConcept),
        itemReference: {
          reference: ingredient.itemReference?.reference ?? "",
          display: ingredient.itemReference?.display ?? "",
        },
        isActive: ingredient.isActive ?? true,
        strengthNumeratorValue: strength.numeratorValue,
        strengthNumeratorUnit: strength.numeratorUnit,
        strengthDenominatorValue: strength.denominatorValue,
        strengthDenominatorUnit: strength.denominatorUnit,
      };
    }),
    batch: { lotNumber: node.batch?.lotNumber ?? "", expirationDate: node.batch?.expirationDate ?? "" },
  };
}

/** Only the filled-in FHIR elements (a FHIR server refuses empty strings, lists and objects). */
function toFhirElements(form: TMedicationForm): Record<string, unknown> {
  const manufacturer = compact({
    reference: form.manufacturer.reference || undefined,
    display: form.manufacturer.display || undefined,
  });
  const batch = compact({
    lotNumber: form.batch.lotNumber || undefined,
    expirationDate: form.batch.expirationDate || undefined,
  });

  return compact({
    status: form.status || undefined,
    code: codeableConceptToFhir(form.code),
    form: codeableConceptToFhir(form.form),
    manufacturer,
    amount: ratioToFhir(
      form.amount.numeratorValue,
      form.amount.numeratorUnit,
      form.amount.denominatorValue,
      form.amount.denominatorUnit,
    ),
    identifier: listToFhir(form.identifier, identifierToFhir),
    ingredient: listToFhir(form.ingredients, (ing) =>
      compact({
        itemCodeableConcept: codeableConceptToFhir(ing.itemCodeableConcept),
        itemReference: compact({
          reference: ing.itemReference.reference || undefined,
          display: ing.itemReference.display || undefined,
        }),
        isActive: ing.isActive,
        strength: ratioToFhir(
          ing.strengthNumeratorValue,
          ing.strengthNumeratorUnit,
          ing.strengthDenominatorValue,
          ing.strengthDenominatorUnit,
        ),
      }),
    ),
    batch,
  }) as Record<string, unknown>;
}

const EDITABLE_ELEMENTS = [
  "status",
  "code",
  "form",
  "manufacturer",
  "amount",
  "identifier",
  "ingredient",
  "batch",
] as const;

export const toFhirInput = (form: TMedicationForm): Record<string, unknown> => toFhirElements(form);

/** A merge-patch: every edited element is sent, and the ones now empty as `null`, which removes them. */
export function toFhirPatch(form: TMedicationForm): Record<string, unknown> {
  const elements = toFhirElements(form);
  return Object.fromEntries(EDITABLE_ELEMENTS.map((key) => [key, elements[key] ?? null]));
}

export function toFhirSort(sort: ListMedicationsQuery["sort"]): string {
  return sort && !sort.desc ? "_lastUpdated" : "-_lastUpdated";
}
