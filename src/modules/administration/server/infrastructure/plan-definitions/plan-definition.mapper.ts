import { compact, stripNulls } from "@/modules/shared/entities/fhir";
import {
  codeableConceptFromFhir,
  codeableConceptToFhir,
  identifierFromFhir,
  identifierToFhir,
  listToFhir,
} from "@/modules/shared/server/fhir/mappers";
import {
  PLAN_CARDINALITY_BEHAVIORS,
  PLAN_GROUPING_BEHAVIORS,
  PLAN_PRECHECK_BEHAVIORS,
  PLAN_PRIORITIES,
  PLAN_REQUIRED_BEHAVIORS,
  PLAN_SELECTION_BEHAVIORS,
  PLAN_STATUSES,
  PLAN_TYPES,
  type PlanActionPriority,
  type PlanDefinition,
  type PlanDefinitionStatus,
  type PlanDefinitionType,
  type TPlanDefinitionForm,
} from "../../../entities/plan-definition";
import type { ListPlanDefinitionsQuery } from "../../domain/plan-definitions.service";
import type { PlanDefinitionNode } from "./plan-definition.documents";

const PLAN_TYPE_SYSTEM = "http://terminology.hl7.org/CodeSystem/plan-definition-type";

const isStatus = (v?: string | null): v is PlanDefinitionStatus =>
  Boolean(v && (PLAN_STATUSES as readonly string[]).includes(v));
const isType = (v?: string | null): v is PlanDefinitionType =>
  Boolean(v && (PLAN_TYPES as readonly string[]).includes(v));
const isPriority = (v?: string | null): v is PlanActionPriority =>
  Boolean(v && (PLAN_PRIORITIES as readonly string[]).includes(v));
const inList = <T extends string>(list: readonly T[], v?: string | null): T | "" =>
  v && (list as readonly string[]).includes(v) ? (v as T) : "";

/** From a FHIR PlanDefinition to our model. Missing values become empty, never `null`. */
export function toPlanDefinition(raw: PlanDefinitionNode): PlanDefinition {
  const node = stripNulls(raw);
  const typeCode = node.type?.coding?.[0]?.code ?? node.type?.text ?? "";
  return {
    id: node.id,
    lastUpdated: node.meta?.lastUpdated ?? undefined,
    title: node.title ?? "",
    name: node.name ?? "",
    subtitle: node.subtitle ?? "",
    status: isStatus(node.status) ? node.status : "active",
    type: isType(typeCode) ? typeCode : "",
    url: node.url ?? "",
    version: node.version ?? "",
    publisher: node.publisher ?? "",
    experimental: node.experimental ?? false,
    description: node.description ?? "",
    usage: node.usage ?? "",
    purpose: node.purpose ?? "",
    copyright: node.copyright ?? "",
    topic: (node.topic ?? []).map(codeableConceptFromFhir),
    goal: (node.goal ?? []).map((g) => ({
      category: codeableConceptFromFhir(g.category),
      description: codeableConceptFromFhir(g.description),
      priority: codeableConceptFromFhir(g.priority),
    })),
    action: (node.action ?? []).map((a) => ({
      title: a.title ?? "",
      description: a.description ?? "",
      code: codeableConceptFromFhir(a.code?.[0]),
      priority: isPriority(a.priority) ? a.priority : "",
      groupingBehavior: inList(PLAN_GROUPING_BEHAVIORS, a.groupingBehavior),
      selectionBehavior: inList(PLAN_SELECTION_BEHAVIORS, a.selectionBehavior),
      requiredBehavior: inList(PLAN_REQUIRED_BEHAVIORS, a.requiredBehavior),
      precheckBehavior: inList(PLAN_PRECHECK_BEHAVIORS, a.precheckBehavior),
      cardinalityBehavior: inList(PLAN_CARDINALITY_BEHAVIORS, a.cardinalityBehavior),
      definitionCanonical: a.definitionCanonical ?? "",
    })),
    identifiers: (node.identifier ?? []).map(identifierFromFhir),
  };
}

/** Only the filled-in FHIR elements (a FHIR server refuses empty strings, lists and objects). */
function toFhirElements(form: TPlanDefinitionForm): Record<string, unknown> {
  return compact({
    title: form.title,
    name: form.name,
    subtitle: form.subtitle,
    status: form.status,
    type: form.type
      ? { coding: [{ system: PLAN_TYPE_SYSTEM, code: form.type }], text: form.type }
      : undefined,
    url: form.url,
    version: form.version,
    publisher: form.publisher,
    experimental: form.experimental,
    description: form.description,
    usage: form.usage,
    purpose: form.purpose,
    copyright: form.copyright,
    topic: listToFhir(form.topic, codeableConceptToFhir),
    goal: listToFhir(form.goal, (g) =>
      compact({
        category: codeableConceptToFhir(g.category),
        description: codeableConceptToFhir(g.description),
        priority: codeableConceptToFhir(g.priority),
      }),
    ),
    action: listToFhir(form.action, (a) => {
      const code = codeableConceptToFhir(a.code);
      return compact({
        title: a.title,
        description: a.description,
        code: code ? [code] : undefined,
        priority: a.priority || undefined,
        groupingBehavior: a.groupingBehavior || undefined,
        selectionBehavior: a.selectionBehavior || undefined,
        requiredBehavior: a.requiredBehavior || undefined,
        precheckBehavior: a.precheckBehavior || undefined,
        cardinalityBehavior: a.cardinalityBehavior || undefined,
        definitionCanonical: a.definitionCanonical,
      });
    }),
    identifier: listToFhir(form.identifiers, identifierToFhir),
  }) as Record<string, unknown>;
}

const EDITABLE_ELEMENTS = [
  "title",
  "name",
  "subtitle",
  "status",
  "type",
  "url",
  "version",
  "publisher",
  "experimental",
  "description",
  "usage",
  "purpose",
  "copyright",
  "topic",
  "goal",
  "action",
  "identifier",
] as const;

export const toFhirInput = (form: TPlanDefinitionForm): Record<string, unknown> => toFhirElements(form);

/** A merge-patch: every edited element is sent, and the ones now empty as `null`, which removes them. */
export function toFhirPatch(form: TPlanDefinitionForm): Record<string, unknown> {
  const elements = toFhirElements(form);
  return Object.fromEntries(EDITABLE_ELEMENTS.map((key) => [key, elements[key] ?? null]));
}

/** FHIR `_sort` value for our sort rule. */
export function toFhirSort(sort: ListPlanDefinitionsQuery["sort"]): string | undefined {
  if (!sort) return "-_lastUpdated";
  const element = sort.field === "lastUpdated" ? "_lastUpdated" : sort.field;
  return sort.desc ? `-${element}` : element;
}
