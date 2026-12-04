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
import { ACTIVE_FILTER_VALUES, type Schedule, type TScheduleForm } from "../../../entities/schedule";
import type { ScheduleSortField } from "../../domain/schedules.service";
import type { ScheduleNode } from "./schedule.nodes";

/** FHIR R4 Schedule <-> our Schedule. All FHIR knowledge for this resource is here. */

/** From a FHIR Schedule to our model. Missing values become empty, never `null`. */
export function toSchedule(raw: ScheduleNode): Schedule {
  const node = stripNulls(raw);
  const concepts = (list?: Parameters<typeof codeableConceptFromFhir>[0][] | null) => (list ?? []).map(codeableConceptFromFhir);
  return {
    id: node.id,
    lastUpdated: node.meta?.lastUpdated ?? undefined,
    // A record without `active` is shown as active.
    active: node.active ?? true,
    actors: (node.actor ?? []).map((item) => referenceFromFhir(item)),
    serviceCategories: concepts(node.serviceCategory),
    serviceTypes: concepts(node.serviceType),
    specialties: concepts(node.specialty),
    planningHorizon: periodFromFhir(node.planningHorizon),
    comment: node.comment ?? "",
    identifiers: (node.identifier ?? []).map(identifierFromFhir),
  };
}

/** Only the filled-in FHIR elements (a FHIR server refuses empty strings, lists and objects). */
function toFhirElements(form: TScheduleForm): Record<string, unknown> {
  return compact({
    // `false` is information, not emptiness: a schedule marked inactive must say so.
    active: form.active,
    identifier: listToFhir(form.identifiers, identifierToFhir),
    serviceCategory: listToFhir(form.serviceCategories, codeableConceptToFhir),
    serviceType: listToFhir(form.serviceTypes, codeableConceptToFhir),
    specialty: listToFhir(form.specialties, codeableConceptToFhir),
    actor: listToFhir(form.actors, referenceToFhir),
    planningHorizon: periodToFhir(form.planningHorizon),
    comment: form.comment,
  }) as Record<string, unknown>;
}

const EDITABLE_ELEMENTS = ["active", "identifier", "serviceCategory", "serviceType", "specialty", "actor", "planningHorizon", "comment"] as const;

export const toFhirInput = (form: TScheduleForm): Record<string, unknown> => toFhirElements(form);

/** A merge-patch: every edited element is sent, and the ones now empty as `null`, which removes them. */
export function toFhirPatch(form: TScheduleForm): Record<string, unknown> {
  const elements = toFhirElements(form);
  return Object.fromEntries(EDITABLE_ELEMENTS.map((key) => [key, elements[key] ?? null]));
}

/** A schedule has no name to search, so the search box is not used. Filters: active, and who or what it is for. */
export function searchParams(query: ListQuery<ScheduleSortField>): SearchParam[] {
  const params: SearchParam[] = [];
  const active = (query.filters.active ?? []).filter((value) => (ACTIVE_FILTER_VALUES as readonly string[]).includes(value));
  // Both values chosen is the same as no filter.
  if (active.length === 1) params.push({ name: "active", value: active[0] });
  // Only a link ("Practitioner/1") is accepted: the value comes from the URL.
  const actors = (query.filters.actor ?? []).filter((value) => /^[A-Za-z]{1,40}\/[A-Za-z0-9\-.]{1,64}$/.test(value));
  if (actors.length > 0) params.push({ name: "actor", value: actors.join(",") });
  return params;
}

export const sortParam = (sort: ListQuery<ScheduleSortField>["sort"]) => toSortParam(sort, { lastUpdated: "_lastUpdated" });

const concept = (fhir: string, form: string): Record<string, string> => ({
  [`${fhir}.*`]: `${form}.*`,
  [`${fhir}.*.text`]: `${form}.*`,
  [`${fhir}.*.coding.*`]: `${form}.*`,
  [`${fhir}.*.coding.*.code`]: `${form}.*`,
});

/** Where FHIR errors that name an element land on the form (`*` = list index). Anything not listed shows above the form. */
export const FIELD_MAP: Record<string, string> = {
  active: "active",
  comment: "comment",
  ...concept("serviceCategory", "serviceCategories"),
  ...concept("serviceType", "serviceTypes"),
  ...concept("specialty", "specialties"),
  "actor.*": "actors.*.reference",
  "actor.*.reference": "actors.*.reference",
  "planningHorizon.start": "planningHorizon.start",
  "planningHorizon.end": "planningHorizon.end",
  ...elements("identifier.*", "identifiers.*", IDENTIFIER_KEYS),
  "identifier.*.type": "identifiers.*.type",
};
