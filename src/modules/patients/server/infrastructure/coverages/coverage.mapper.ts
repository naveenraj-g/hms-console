import { compact, stripNulls } from "@/modules/shared/entities/fhir";
import { toSortParam, type ListQuery, type SearchParam } from "@/modules/shared/server/fhir/resource-service";
import { IDENTIFIER_KEYS, elements } from "@/modules/shared/server/fhir/field-map";
import {
  codeableConceptFromFhir,
  codeableConceptToFhir,
  identifierFromFhir,
  identifierToFhir,
  listToFhir,
  periodFromFhir,
  periodToFhir,
  referenceFromFhir,
  referenceToFhir,
} from "@/modules/shared/server/fhir/mappers";
import { COVERAGE_STATUSES, type Coverage, type TCoverageForm } from "../../../entities/coverage";
import type { CoverageSortField } from "../../domain/coverages.service";
import type { CoverageNode } from "./coverage.nodes";

/** FHIR R4 Coverage <-> our Coverage. All FHIR knowledge for this resource is here. */

const isStatus = (value?: string | null): value is TCoverageForm["status"] => (COVERAGE_STATUSES as readonly string[]).includes(value ?? "");
const text = (value?: number | string | null) => (value == null ? "" : String(value));

/** From a FHIR Coverage to our model. Missing values become empty, never `null`. */
export function toCoverage(raw: CoverageNode): Coverage {
  const node = stripNulls(raw);
  return {
    id: node.id,
    lastUpdated: node.meta?.lastUpdated ?? undefined,
    status: isStatus(node.status) ? node.status : "active",
    type: codeableConceptFromFhir(node.type),
    beneficiary: referenceFromFhir(node.beneficiary),
    policyHolder: referenceFromFhir(node.policyHolder),
    subscriber: referenceFromFhir(node.subscriber),
    subscriberId: node.subscriberId ?? "",
    dependent: node.dependent ?? "",
    relationship: codeableConceptFromFhir(node.relationship),
    period: periodFromFhir(node.period),
    payors: (node.payor ?? []).map((item) => referenceFromFhir(item)),
    classes: (node.class ?? []).map((row) => ({ type: codeableConceptFromFhir(row.type), value: row.value ?? "", name: row.name ?? "" })),
    order: text(node.order),
    network: node.network ?? "",
    costs: (node.costToBeneficiary ?? []).map((row) => {
      // A cost is money or a quantity, not both.
      const money = row.valueMoney?.value != null;
      const quantity = row.valueQuantity?.value != null;
      return {
        type: codeableConceptFromFhir(row.type),
        kind: money ? "money" : quantity ? "quantity" : "",
        value: text(money ? row.valueMoney?.value : row.valueQuantity?.value),
        unit: (money ? row.valueMoney?.currency : row.valueQuantity?.unit) ?? "",
        exceptions: (row.exception ?? []).map((item) => ({ type: codeableConceptFromFhir(item.type), period: periodFromFhir(item.period) })),
      };
    }),
    subrogation: node.subrogation ?? false,
    contracts: (node.contract ?? []).map((item) => referenceFromFhir(item)),
    identifiers: (node.identifier ?? []).map(identifierFromFhir),
  };
}

/** Only the filled-in FHIR elements (a FHIR server refuses empty strings, lists and objects). */
function toFhirElements(form: TCoverageForm): Record<string, unknown> {
  return compact({
    status: form.status,
    type: codeableConceptToFhir(form.type),
    policyHolder: referenceToFhir(form.policyHolder),
    subscriber: referenceToFhir(form.subscriber),
    subscriberId: form.subscriberId,
    beneficiary: referenceToFhir(form.beneficiary),
    dependent: form.dependent,
    relationship: codeableConceptToFhir(form.relationship),
    period: periodToFhir(form.period),
    payor: listToFhir(form.payors, referenceToFhir),
    class: listToFhir(form.classes, (row) => compact({ type: codeableConceptToFhir(row.type), value: row.value, name: row.name })),
    order: form.order ? Number(form.order) : undefined,
    network: form.network,
    costToBeneficiary: listToFhir(form.costs, (row) =>
      compact({
        type: codeableConceptToFhir(row.type),
        // The gateway's Decimal is a GraphQL Float, so the amount goes as a number.
        ...(row.value && row.kind === "money" ? { valueMoney: compact({ value: Number(row.value), currency: row.unit }) } : {}),
        ...(row.value && row.kind === "quantity" ? { valueQuantity: compact({ value: Number(row.value), unit: row.unit }) } : {}),
        exception: listToFhir(row.exceptions, (item) => compact({ type: codeableConceptToFhir(item.type), period: periodToFhir(item.period) })),
      }),
    ),
    // `false` is information, not emptiness; an unset flag is left out.
    ...(form.subrogation ? { subrogation: true } : {}),
    contract: listToFhir(form.contracts, referenceToFhir),
    identifier: listToFhir(form.identifiers, identifierToFhir),
  }) as Record<string, unknown>;
}

const EDITABLE_ELEMENTS = [
  "status", "type", "policyHolder", "subscriber", "subscriberId", "beneficiary", "dependent", "relationship", "period", "payor",
  "class", "order", "network", "costToBeneficiary", "subrogation", "contract", "identifier",
] as const;

export const toFhirInput = (form: TCoverageForm): Record<string, unknown> => toFhirElements(form);

/** A merge-patch: every edited element is sent, and the ones now empty as `null`, which removes them. */
export function toFhirPatch(form: TCoverageForm): Record<string, unknown> {
  const elements = toFhirElements(form);
  return Object.fromEntries(EDITABLE_ELEMENTS.map((key) => [key, elements[key] ?? null]));
}

/** A coverage has no name to search, so the search box is not used. Filters: status, and the patient it is for. */
export function searchParams(query: ListQuery<CoverageSortField>): SearchParam[] {
  const params: SearchParam[] = [];
  const statuses = (query.filters.status ?? []).filter((value) => (COVERAGE_STATUSES as readonly string[]).includes(value));
  if (statuses.length > 0) params.push({ name: "status", value: statuses.join(",") });
  // Only a link to a patient is accepted: the value comes from the URL.
  const patients = (query.filters.patient ?? []).filter((value) => /^Patient\/[A-Za-z0-9\-.]{1,64}$/.test(value));
  if (patients.length > 0) params.push({ name: "patient", value: patients.join(",") });
  return params;
}

export const sortParam = (sort: ListQuery<CoverageSortField>["sort"]) => toSortParam(sort, { lastUpdated: "_lastUpdated" });

const concept = (fhir: string, form: string): Record<string, string> => ({
  [fhir]: form,
  [`${fhir}.text`]: form,
  [`${fhir}.coding.*`]: form,
  [`${fhir}.coding.*.code`]: form,
});
const reference = (fhir: string, form: string): Record<string, string> => ({
  [fhir]: `${form}.reference`,
  [`${fhir}.reference`]: `${form}.reference`,
});

/** Where FHIR errors that name an element land on the form (`*` = list index). Anything not listed shows above the form. */
export const FIELD_MAP: Record<string, string> = {
  status: "status",
  ...concept("type", "type"),
  ...reference("policyHolder", "policyHolder"),
  ...reference("subscriber", "subscriber"),
  ...reference("beneficiary", "beneficiary"),
  subscriberId: "subscriberId",
  dependent: "dependent",
  ...concept("relationship", "relationship"),
  "period.start": "period.start",
  "period.end": "period.end",
  ...reference("payor.*", "payors.*"),
  ...concept("class.*.type", "classes.*.type"),
  "class.*.value": "classes.*.value",
  "class.*.name": "classes.*.name",
  order: "order",
  network: "network",
  ...concept("costToBeneficiary.*.type", "costs.*.type"),
  "costToBeneficiary.*.valueMoney": "costs.*.value",
  "costToBeneficiary.*.valueMoney.value": "costs.*.value",
  "costToBeneficiary.*.valueMoney.currency": "costs.*.unit",
  "costToBeneficiary.*.valueQuantity": "costs.*.value",
  "costToBeneficiary.*.valueQuantity.value": "costs.*.value",
  "costToBeneficiary.*.valueQuantity.unit": "costs.*.unit",
  ...concept("costToBeneficiary.*.exception.*.type", "costs.*.exceptions.*.type"),
  "costToBeneficiary.*.exception.*.period.start": "costs.*.exceptions.*.period.start",
  "costToBeneficiary.*.exception.*.period.end": "costs.*.exceptions.*.period.end",
  subrogation: "subrogation",
  ...reference("contract.*", "contracts.*"),
  ...elements("identifier.*", "identifiers.*", IDENTIFIER_KEYS),
  "identifier.*.type": "identifiers.*.type",
};
