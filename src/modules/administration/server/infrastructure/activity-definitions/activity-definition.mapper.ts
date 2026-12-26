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
  ACTIVITY_INTENTS,
  ACTIVITY_KINDS,
  ACTIVITY_PRIORITIES,
  ACTIVITY_STATUSES,
  type ActivityDefinition,
  type ActivityIntent,
  type ActivityKind,
  type ActivityPriority,
  type ActivityStatus,
  type TActivityDefinitionForm,
} from "../../../entities/activity-definition";
import type { ListActivityDefinitionsQuery } from "../../domain/activity-definitions.service";
import type { ActivityDefinitionNode } from "./activity-definition.documents";

/** FHIR R4 ActivityDefinition <-> our ActivityDefinition. All FHIR knowledge lives here. */

const isStatus = (v?: string | null): v is ActivityStatus =>
  Boolean(v && (ACTIVITY_STATUSES as readonly string[]).includes(v));
const isKind = (v?: string | null): v is ActivityKind =>
  Boolean(v && (ACTIVITY_KINDS as readonly string[]).includes(v));
const isIntent = (v?: string | null): v is ActivityIntent =>
  Boolean(v && (ACTIVITY_INTENTS as readonly string[]).includes(v));
const isPriority = (v?: string | null): v is ActivityPriority =>
  Boolean(v && (ACTIVITY_PRIORITIES as readonly string[]).includes(v));

/** From a FHIR ActivityDefinition to our model. Missing values become empty, never `null`. */
export function toActivityDefinition(raw: ActivityDefinitionNode): ActivityDefinition {
  const node = stripNulls(raw);
  return {
    id: node.id,
    lastUpdated: node.meta?.lastUpdated ?? undefined,
    title: node.title ?? "",
    name: node.name ?? "",
    subtitle: node.subtitle ?? "",
    status: isStatus(node.status) ? node.status : "active",
    experimental: node.experimental ?? false,
    code: codeableConceptFromFhir(node.code),
    kind: isKind(node.kind) ? node.kind : "",
    intent: isIntent(node.intent) ? node.intent : "",
    priority: isPriority(node.priority) ? node.priority : "",
    doNotPerform: node.doNotPerform ?? false,
    description: node.description ?? "",
    usage: node.usage ?? "",
    purpose: node.purpose ?? "",
    specimenRequirement: (node.specimenRequirement ?? []).map((r) => referenceFromFhir(r)),
    observationResultRequirement: (node.observationResultRequirement ?? []).map((r) => referenceFromFhir(r)),
    location: referenceFromFhir(node.location),
    bodySite: (node.bodySite ?? []).map(codeableConceptFromFhir),
    topic: (node.topic ?? []).map(codeableConceptFromFhir),
    url: node.url ?? "",
    version: node.version ?? "",
    publisher: node.publisher ?? "",
    copyright: node.copyright ?? "",
    identifiers: (node.identifier ?? []).map(identifierFromFhir),
  };
}

/** Only the filled-in FHIR elements (a FHIR server refuses empty strings, lists and objects). */
function toFhirElements(form: TActivityDefinitionForm): Record<string, unknown> {
  return compact({
    title: form.title,
    name: form.name,
    subtitle: form.subtitle,
    status: form.status,
    experimental: form.experimental,
    code: codeableConceptToFhir(form.code),
    kind: form.kind || undefined,
    intent: form.intent || undefined,
    priority: form.priority || undefined,
    doNotPerform: form.doNotPerform,
    description: form.description,
    usage: form.usage,
    purpose: form.purpose,
    specimenRequirement: listToFhir(form.specimenRequirement, referenceToFhir),
    observationResultRequirement: listToFhir(form.observationResultRequirement, referenceToFhir),
    location: referenceToFhir(form.location),
    bodySite: listToFhir(form.bodySite, codeableConceptToFhir),
    topic: listToFhir(form.topic, codeableConceptToFhir),
    url: form.url,
    version: form.version,
    publisher: form.publisher,
    copyright: form.copyright,
    identifier: listToFhir(form.identifiers, identifierToFhir),
  }) as Record<string, unknown>;
}

const EDITABLE_ELEMENTS = [
  "title",
  "name",
  "subtitle",
  "status",
  "experimental",
  "code",
  "kind",
  "intent",
  "priority",
  "doNotPerform",
  "description",
  "usage",
  "purpose",
  "specimenRequirement",
  "observationResultRequirement",
  "location",
  "bodySite",
  "topic",
  "url",
  "version",
  "publisher",
  "copyright",
  "identifier",
] as const;

export const toFhirInput = (form: TActivityDefinitionForm): Record<string, unknown> => toFhirElements(form);

/** A merge-patch: every edited element is sent, and the ones now empty as `null`, which removes them. */
export function toFhirPatch(form: TActivityDefinitionForm): Record<string, unknown> {
  const elements = toFhirElements(form);
  return Object.fromEntries(EDITABLE_ELEMENTS.map((key) => [key, elements[key] ?? null]));
}

/** FHIR `_sort` value for our sort rule. */
export function toFhirSort(sort: ListActivityDefinitionsQuery["sort"]): string | undefined {
  if (!sort) return "-_lastUpdated";
  const element = sort.field === "lastUpdated" ? "_lastUpdated" : sort.field;
  return sort.desc ? `-${element}` : element;
}
