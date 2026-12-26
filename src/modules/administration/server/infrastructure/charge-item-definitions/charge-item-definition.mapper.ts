import { compact, stripNulls } from "@/modules/shared/entities/fhir";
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
import {
  CHARGE_ITEM_DEFINITION_STATUSES,
  PRICE_COMPONENT_TYPES,
  type ChargeItemDefinition,
  type ChargeItemDefinitionStatus,
  type PriceComponentType,
  type TChargeItemDefinitionForm,
} from "../../../entities/charge-item-definition";
import type { ListChargeItemDefinitionsQuery } from "../../domain/charge-item-definitions.service";
import type { ChargeItemDefinitionNode } from "./charge-item-definition.documents";

/** FHIR R5 ChargeItemDefinition <-> our ChargeItemDefinition. All FHIR knowledge lives here. */

const isStatus = (v?: string | null): v is ChargeItemDefinitionStatus =>
  Boolean(v && (CHARGE_ITEM_DEFINITION_STATUSES as readonly string[]).includes(v));

const isComponentType = (v?: string | null): v is PriceComponentType =>
  Boolean(v && (PRICE_COMPONENT_TYPES as readonly string[]).includes(v));

/** From a FHIR R5 ChargeItemDefinition to our model. Missing values become empty, never `null`. */
export function toChargeItemDefinition(raw: ChargeItemDefinitionNode): ChargeItemDefinition {
  const node = stripNulls(raw);
  return {
    id: node.id,
    lastUpdated: node.meta?.lastUpdated ?? undefined,
    title: node.title ?? "",
    name: node.name ?? "",
    status: isStatus(node.status) ? node.status : "active",
    url: node.url ?? "",
    version: node.version ?? "",
    publisher: node.publisher ?? "",
    experimental: node.experimental ?? false,
    code: codeableConceptFromFhir(node.code),
    description: node.description ?? "",
    purpose: node.purpose ?? "",
    copyright: node.copyright ?? "",
    instance: (node.instance ?? []).map((r) => referenceFromFhir(r)),
    applicability: (node.applicability ?? []).map((a) => ({
      description: a.condition?.description ?? "",
      expression: a.condition?.expression ?? "",
      language: a.condition?.language ?? "",
      effectivePeriod: periodFromFhir(a.effectivePeriod),
    })),
    propertyGroup: (node.propertyGroup ?? []).map((group) => ({
      priceComponent: (group.priceComponent ?? []).map((pc) => ({
        type: isComponentType(pc.type) ? pc.type : "base",
        code: codeableConceptFromFhir(pc.code),
        factor: pc.factor !== undefined && pc.factor !== null ? String(pc.factor) : "",
        amountValue:
          pc.amount?.value !== undefined && pc.amount?.value !== null ? String(pc.amount.value) : "",
        amountCurrency: pc.amount?.currency ?? "INR",
      })),
    })),
    identifiers: (node.identifier ?? []).map(identifierFromFhir),
  };
}

/** Only the filled-in FHIR elements (a FHIR server refuses empty strings, lists and objects). */
function toFhirElements(form: TChargeItemDefinitionForm): Record<string, unknown> {
  return compact({
    title: form.title,
    name: form.name,
    status: form.status,
    url: form.url,
    version: form.version,
    publisher: form.publisher,
    experimental: form.experimental,
    code: codeableConceptToFhir(form.code),
    description: form.description,
    purpose: form.purpose,
    copyright: form.copyright,
    instance: listToFhir(form.instance, referenceToFhir),
    applicability: listToFhir(form.applicability, (a) =>
      compact({
        condition: compact({
          description: a.description,
          expression: a.expression,
          language: a.language,
        }),
        effectivePeriod: periodToFhir(a.effectivePeriod),
      }),
    ),
    propertyGroup: listToFhir(form.propertyGroup, (group) =>
      compact({
        priceComponent: listToFhir(group.priceComponent, (pc) => {
          const factor = pc.factor ? Number(pc.factor) : undefined;
          const amountVal = pc.amountValue ? Number(pc.amountValue) : undefined;
          return compact({
            type: pc.type,
            code: codeableConceptToFhir(pc.code),
            factor: factor !== undefined && !Number.isNaN(factor) ? factor : undefined,
            amount:
              amountVal !== undefined && !Number.isNaN(amountVal)
                ? compact({ value: amountVal, currency: pc.amountCurrency || "INR" })
                : undefined,
          });
        }),
      }),
    ),
    identifier: listToFhir(form.identifiers, identifierToFhir),
  }) as Record<string, unknown>;
}

const EDITABLE_ELEMENTS = [
  "title",
  "name",
  "status",
  "url",
  "version",
  "publisher",
  "experimental",
  "code",
  "description",
  "purpose",
  "copyright",
  "instance",
  "applicability",
  "propertyGroup",
  "identifier",
] as const;

export const toFhirInput = (form: TChargeItemDefinitionForm): Record<string, unknown> => toFhirElements(form);

/** A merge-patch: every edited element is sent, and the ones now empty as `null`, which removes them. */
export function toFhirPatch(form: TChargeItemDefinitionForm): Record<string, unknown> {
  const elements = toFhirElements(form);
  return Object.fromEntries(EDITABLE_ELEMENTS.map((key) => [key, elements[key] ?? null]));
}

/** FHIR `_sort` value for our sort rule. */
export function toFhirSort(sort: ListChargeItemDefinitionsQuery["sort"]): string | undefined {
  if (!sort) return "-_lastUpdated";
  const element = sort.field === "lastUpdated" ? "_lastUpdated" : sort.field;
  return sort.desc ? `-${element}` : element;
}
