import { compact, stripNulls } from "@/modules/shared/entities/fhir";
import {
  codeableConceptFromFhir,
  codeableConceptToFhir,
  identifierFromFhir,
  identifierToFhir,
  listToFhir,
  referenceFromFhir,
  referenceToFhir,
} from "@/modules/shared/server/fhir/mappers";
import {
  OBSERVATION_DATA_TYPES,
  OBSERVATION_INTERVAL_GENDERS,
  OBSERVATION_RANGE_CATEGORIES,
  type ObservationDataType,
  type ObservationDefinition,
  type ObservationIntervalGender,
  type ObservationRangeCategory,
  type QuantityRangeForm,
  type SimpleQuantityForm,
  type TObservationDefinitionForm,
} from "../../../entities/observation-definition";
import type { ListObservationDefinitionsQuery } from "../../domain/observation-definitions.service";
import type { ObservationDefinitionNode } from "./observation-definition.documents";

/** FHIR R4 ObservationDefinition <-> our ObservationDefinition. All FHIR knowledge lives here. */

const isDataType = (value: string): value is ObservationDataType =>
  (OBSERVATION_DATA_TYPES as readonly string[]).includes(value);

const isRangeCategory = (value?: string | null): value is ObservationRangeCategory =>
  Boolean(value && (OBSERVATION_RANGE_CATEGORIES as readonly string[]).includes(value));

const isGender = (value?: string | null): value is ObservationIntervalGender =>
  Boolean(value && (OBSERVATION_INTERVAL_GENDERS as readonly string[]).includes(value));

const quantityFromFhir = (
  q?: { value?: number | string | null; unit?: string | null; system?: string | null; code?: string | null } | null,
): SimpleQuantityForm => ({
  value: q?.value !== undefined && q?.value !== null ? String(q.value) : "",
  unit: q?.unit ?? "",
  system: q?.system ?? "",
  code: q?.code ?? "",
});

const quantityToFhir = (q: SimpleQuantityForm) => {
  const num = q.value ? Number(q.value) : undefined;
  return compact({
    value: num !== undefined && !Number.isNaN(num) ? num : undefined,
    unit: q.unit,
    system: q.system,
    code: q.code,
  });
};

const rangeFromFhir = (
  r?: { low?: Parameters<typeof quantityFromFhir>[0]; high?: Parameters<typeof quantityFromFhir>[0] } | null,
): QuantityRangeForm => ({
  low: quantityFromFhir(r?.low),
  high: quantityFromFhir(r?.high),
});

const rangeToFhir = (r: QuantityRangeForm) =>
  compact({
    low: quantityToFhir(r.low),
    high: quantityToFhir(r.high),
  });

/** From a FHIR ObservationDefinition to our model. Missing values become empty, never `null`. */
export function toObservationDefinition(raw: ObservationDefinitionNode): ObservationDefinition {
  const node = stripNulls(raw);
  return {
    id: node.id,
    lastUpdated: node.meta?.lastUpdated ?? undefined,
    code: codeableConceptFromFhir(node.code),
    categories: (node.category ?? []).map(codeableConceptFromFhir),
    identifiers: (node.identifier ?? []).map(identifierFromFhir),
    preferredReportName: node.preferredReportName ?? "",
    permittedDataType: (node.permittedDataType ?? []).filter(isDataType),
    multipleResultsAllowed: node.multipleResultsAllowed ?? false,
    method: codeableConceptFromFhir(node.method),
    quantitativeDetails: {
      customaryUnit: codeableConceptFromFhir(node.quantitativeDetails?.customaryUnit),
      unit: codeableConceptFromFhir(node.quantitativeDetails?.unit),
      conversionFactor:
        node.quantitativeDetails?.conversionFactor !== undefined && node.quantitativeDetails?.conversionFactor !== null
          ? String(node.quantitativeDetails.conversionFactor)
          : "",
      decimalPrecision:
        node.quantitativeDetails?.decimalPrecision !== undefined && node.quantitativeDetails?.decimalPrecision !== null
          ? String(node.quantitativeDetails.decimalPrecision)
          : "",
    },
    qualifiedInterval: (node.qualifiedInterval ?? []).map((row) => ({
      category: isRangeCategory(row.category) ? row.category : "",
      range: rangeFromFhir(row.range),
      context: codeableConceptFromFhir(row.context),
      appliesTo: (row.appliesTo ?? []).map(codeableConceptFromFhir),
      gender: isGender(row.gender) ? row.gender : "",
      age: rangeFromFhir(row.age),
      gestationalAge: rangeFromFhir(row.gestationalAge),
      condition: row.condition ?? "",
    })),
    validCodedValueSet: referenceFromFhir(node.validCodedValueSet),
    normalCodedValueSet: referenceFromFhir(node.normalCodedValueSet),
    abnormalCodedValueSet: referenceFromFhir(node.abnormalCodedValueSet),
    criticalCodedValueSet: referenceFromFhir(node.criticalCodedValueSet),
  };
}

/** Only the filled-in FHIR elements (a FHIR server refuses empty strings, lists and objects). */
function toFhirElements(form: TObservationDefinitionForm): Record<string, unknown> {
  const conversionFactor = form.quantitativeDetails.conversionFactor
    ? Number(form.quantitativeDetails.conversionFactor)
    : undefined;
  const decimalPrecision = form.quantitativeDetails.decimalPrecision
    ? Number.parseInt(form.quantitativeDetails.decimalPrecision, 10)
    : undefined;

  return compact({
    code: codeableConceptToFhir(form.code),
    category: listToFhir(form.categories, codeableConceptToFhir),
    identifier: listToFhir(form.identifiers, identifierToFhir),
    preferredReportName: form.preferredReportName,
    permittedDataType: form.permittedDataType,
    multipleResultsAllowed: form.multipleResultsAllowed,
    method: codeableConceptToFhir(form.method),
    quantitativeDetails: compact({
      customaryUnit: codeableConceptToFhir(form.quantitativeDetails.customaryUnit),
      unit: codeableConceptToFhir(form.quantitativeDetails.unit),
      conversionFactor: conversionFactor !== undefined && !Number.isNaN(conversionFactor) ? conversionFactor : undefined,
      decimalPrecision: decimalPrecision !== undefined && !Number.isNaN(decimalPrecision) ? decimalPrecision : undefined,
    }),
    qualifiedInterval: listToFhir(form.qualifiedInterval, (row) =>
      compact({
        category: row.category || undefined,
        range: rangeToFhir(row.range),
        context: codeableConceptToFhir(row.context),
        appliesTo: listToFhir(row.appliesTo, codeableConceptToFhir),
        gender: row.gender || undefined,
        age: rangeToFhir(row.age),
        gestationalAge: rangeToFhir(row.gestationalAge),
        condition: row.condition,
      }),
    ),
    validCodedValueSet: referenceToFhir(form.validCodedValueSet),
    normalCodedValueSet: referenceToFhir(form.normalCodedValueSet),
    abnormalCodedValueSet: referenceToFhir(form.abnormalCodedValueSet),
    criticalCodedValueSet: referenceToFhir(form.criticalCodedValueSet),
  }) as Record<string, unknown>;
}

const EDITABLE_ELEMENTS = [
  "code",
  "category",
  "identifier",
  "preferredReportName",
  "permittedDataType",
  "multipleResultsAllowed",
  "method",
  "quantitativeDetails",
  "qualifiedInterval",
  "validCodedValueSet",
  "normalCodedValueSet",
  "abnormalCodedValueSet",
  "criticalCodedValueSet",
] as const;

export const toFhirInput = (form: TObservationDefinitionForm): Record<string, unknown> => toFhirElements(form);

/** A merge-patch: every edited element is sent, and the ones now empty as `null`, which removes them. */
export function toFhirPatch(form: TObservationDefinitionForm): Record<string, unknown> {
  const elements = toFhirElements(form);
  return Object.fromEntries(EDITABLE_ELEMENTS.map((key) => [key, elements[key] ?? null]));
}

/** FHIR `_sort` value for our sort rule. */
export function toFhirSort(sort: ListObservationDefinitionsQuery["sort"]): string | undefined {
  if (!sort) return "-_lastUpdated";
  return sort.desc ? "-_lastUpdated" : "_lastUpdated";
}
