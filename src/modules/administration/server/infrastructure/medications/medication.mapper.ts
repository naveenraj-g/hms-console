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

type QuantityNode = { value?: number | string | null; unit?: string | null; system?: string | null; code?: string | null } | null | undefined;

const quantityToFhir = (value: string, unit: string, code: string, system: string): Record<string, unknown> | undefined => {
  const num = value !== "" ? Number(value) : undefined;
  return compact({
    value: num !== undefined && Number.isFinite(num) ? num : undefined,
    unit: unit || undefined,
    // A code without its system is not valid FHIR, so both or neither are written.
    system: code && system ? system : undefined,
    code: code && system ? code : undefined,
  });
};

type RatioForm = {
  numeratorValue: string;
  numeratorUnit: string;
  numeratorCode: string;
  numeratorSystem: string;
  denominatorValue: string;
  denominatorUnit: string;
  denominatorCode: string;
  denominatorSystem: string;
};

const ratioToFhir = (r: RatioForm): Record<string, unknown> | undefined =>
  compact({
    numerator: quantityToFhir(r.numeratorValue, r.numeratorUnit, r.numeratorCode, r.numeratorSystem),
    denominator: quantityToFhir(r.denominatorValue, r.denominatorUnit, r.denominatorCode, r.denominatorSystem),
  });

const stringOf = (value: number | string | null | undefined): string => (value !== undefined && value !== null ? String(value) : "");

const ratioFromFhir = (r?: { numerator?: QuantityNode; denominator?: QuantityNode } | null): MedicationRatioForm => ({
  numeratorValue: stringOf(r?.numerator?.value),
  numeratorUnit: r?.numerator?.unit ?? "",
  numeratorCode: r?.numerator?.code ?? "",
  numeratorSystem: r?.numerator?.system ?? "",
  denominatorValue: stringOf(r?.denominator?.value),
  denominatorUnit: r?.denominator?.unit ?? "",
  denominatorCode: r?.denominator?.code ?? "",
  denominatorSystem: r?.denominator?.system ?? "",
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
        strengthNumeratorCode: strength.numeratorCode,
        strengthNumeratorSystem: strength.numeratorSystem,
        strengthDenominatorCode: strength.denominatorCode,
        strengthDenominatorSystem: strength.denominatorSystem,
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
    amount: ratioToFhir(form.amount),
    identifier: listToFhir(form.identifier, identifierToFhir),
    ingredient: listToFhir(form.ingredients, (ing) =>
      compact({
        itemCodeableConcept: codeableConceptToFhir(ing.itemCodeableConcept),
        itemReference: compact({
          reference: ing.itemReference.reference || undefined,
          display: ing.itemReference.display || undefined,
        }),
        isActive: ing.isActive,
        strength: ratioToFhir({
          numeratorValue: ing.strengthNumeratorValue,
          numeratorUnit: ing.strengthNumeratorUnit,
          numeratorCode: ing.strengthNumeratorCode,
          numeratorSystem: ing.strengthNumeratorSystem,
          denominatorValue: ing.strengthDenominatorValue,
          denominatorUnit: ing.strengthDenominatorUnit,
          denominatorCode: ing.strengthDenominatorCode,
          denominatorSystem: ing.strengthDenominatorSystem,
        }),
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
