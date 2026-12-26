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

/** What a row keeps besides the elements the form shows: everything else the gateway returned for it. */
const extraOf = (row: Record<string, unknown>, shown: readonly string[]): Record<string, unknown> =>
  Object.fromEntries(Object.entries(row).filter(([key, value]) => !shown.includes(key) && value !== undefined && value !== null));

const GOAL_SHOWN = ["category", "description", "priority"] as const;
const ACTION_SHOWN = [
  "title",
  "description",
  "code",
  "priority",
  "groupingBehavior",
  "selectionBehavior",
  "requiredBehavior",
  "precheckBehavior",
  "cardinalityBehavior",
  "definitionCanonical",
] as const;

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
    // A status this form does not know is shown as "unknown", never silently as "active".
    status: isStatus(node.status) ? node.status : "unknown",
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
      extra: extraOf(g, GOAL_SHOWN),
    })),
    action: (node.action ?? []).map((a) => ({
      title: a.title ?? "",
      description: a.description ?? "",
      code: (a.code ?? []).map(codeableConceptFromFhir),
      priority: isPriority(a.priority) ? a.priority : "",
      groupingBehavior: inList(PLAN_GROUPING_BEHAVIORS, a.groupingBehavior),
      selectionBehavior: inList(PLAN_SELECTION_BEHAVIORS, a.selectionBehavior),
      requiredBehavior: inList(PLAN_REQUIRED_BEHAVIORS, a.requiredBehavior),
      precheckBehavior: inList(PLAN_PRECHECK_BEHAVIORS, a.precheckBehavior),
      cardinalityBehavior: inList(PLAN_CARDINALITY_BEHAVIORS, a.cardinalityBehavior),
      definition: { reference: a.definitionCanonical ?? "", display: "" },
      extra: extraOf(a, ACTION_SHOWN),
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
        ...g.extra,
        category: codeableConceptToFhir(g.category),
        description: codeableConceptToFhir(g.description),
        priority: codeableConceptToFhir(g.priority),
      }),
    ),
    action: listToFhir(form.action, (a) =>
      compact({
        ...a.extra,
        title: a.title,
        description: a.description,
        code: listToFhir(a.code, codeableConceptToFhir),
        priority: a.priority || undefined,
        groupingBehavior: a.groupingBehavior || undefined,
        selectionBehavior: a.selectionBehavior || undefined,
        requiredBehavior: a.requiredBehavior || undefined,
        precheckBehavior: a.precheckBehavior || undefined,
        cardinalityBehavior: a.cardinalityBehavior || undefined,
        definitionCanonical: a.definition.reference
      }),
    ),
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
