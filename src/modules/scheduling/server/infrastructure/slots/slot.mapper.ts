import { compact, stripNulls } from "@/modules/shared/entities/fhir";
import { toSortParam, type ListQuery, type SearchParam } from "@/modules/shared/server/fhir/resource-service";
import { IDENTIFIER_KEYS, elements } from "@/modules/shared/server/fhir/field-map";
import {
  codeableConceptFromFhir,
  codeableConceptToFhir,
  dateTimeToFhir,
  identifierFromFhir,
  identifierToFhir,
  listToFhir,
  referenceFromFhir,
  referenceToFhir,
} from "@/modules/shared/server/fhir/mappers";
import { SLOT_STATUSES, type Slot, type TSlotForm } from "../../../entities/slot";
import type { SlotSortField } from "../../domain/slots.service";
import type { SlotNode } from "./slot.nodes";

/** FHIR R4 Slot <-> our Slot. All FHIR knowledge for this resource is here. */

const isStatus = (value?: string | null): value is TSlotForm["status"] => (SLOT_STATUSES as readonly string[]).includes(value ?? "");

/** From a FHIR Slot to our model. Missing values become empty, never `null`. */
export function toSlot(raw: SlotNode): Slot {
  const node = stripNulls(raw);
  const concepts = (list?: Parameters<typeof codeableConceptFromFhir>[0][] | null) => (list ?? []).map(codeableConceptFromFhir);
  return {
    id: node.id,
    lastUpdated: node.meta?.lastUpdated ?? undefined,
    status: isStatus(node.status) ? node.status : "free",
    schedule: referenceFromFhir(node.schedule),
    start: node.start ?? "",
    end: node.end ?? "",
    appointmentType: codeableConceptFromFhir(node.appointmentType),
    serviceCategories: concepts(node.serviceCategory),
    serviceTypes: concepts(node.serviceType),
    specialties: concepts(node.specialty),
    overbooked: node.overbooked ?? false,
    comment: node.comment ?? "",
    identifiers: (node.identifier ?? []).map(identifierFromFhir),
  };
}

/** Only the filled-in FHIR elements (a FHIR server refuses empty strings, lists and objects). */
function toFhirElements(form: TSlotForm): Record<string, unknown> {
  return compact({
    status: form.status,
    schedule: referenceToFhir(form.schedule),
    start: dateTimeToFhir(form.start),
    end: dateTimeToFhir(form.end),
    appointmentType: codeableConceptToFhir(form.appointmentType),
    serviceCategory: listToFhir(form.serviceCategories, codeableConceptToFhir),
    serviceType: listToFhir(form.serviceTypes, codeableConceptToFhir),
    specialty: listToFhir(form.specialties, codeableConceptToFhir),
    // `false` is information, not emptiness.
    overbooked: form.overbooked,
    comment: form.comment,
    identifier: listToFhir(form.identifiers, identifierToFhir),
  }) as Record<string, unknown>;
}

const EDITABLE_ELEMENTS = ["status", "schedule", "start", "end", "appointmentType", "serviceCategory", "serviceType", "specialty", "overbooked", "comment", "identifier"] as const;

export const toFhirInput = (form: TSlotForm): Record<string, unknown> => toFhirElements(form);

/** A merge-patch: every edited element is sent, and the ones now empty as `null`, which removes them. */
export function toFhirPatch(form: TSlotForm): Record<string, unknown> {
  const elements = toFhirElements(form);
  return Object.fromEntries(EDITABLE_ELEMENTS.map((key) => [key, elements[key] ?? null]));
}

/** A slot has no name to search, so the search box is not used. Filters: status, and the schedule it belongs to. */
export function searchParams(query: ListQuery<SlotSortField>): SearchParam[] {
  const params: SearchParam[] = [];
  const statuses = (query.filters.status ?? []).filter((value) => (SLOT_STATUSES as readonly string[]).includes(value));
  if (statuses.length > 0) params.push({ name: "status", value: statuses.join(",") });
  // Only a link to a schedule is accepted: the value comes from the URL.
  const schedules = (query.filters.schedule ?? []).filter((value) => /^Schedule\/[A-Za-z0-9\-.]{1,64}$/.test(value));
  if (schedules.length > 0) params.push({ name: "schedule", value: schedules.join(",") });
  return params;
}

export const sortParam = (sort: ListQuery<SlotSortField>["sort"]) => toSortParam(sort, { start: "start", lastUpdated: "_lastUpdated" });

const concept = (fhir: string, form: string): Record<string, string> => ({
  [fhir]: form,
  [`${fhir}.text`]: form,
  [`${fhir}.coding.*`]: form,
  [`${fhir}.coding.*.code`]: form,
});

/** Where FHIR errors that name an element land on the form (`*` = list index). Anything not listed shows above the form. */
export const FIELD_MAP: Record<string, string> = {
  status: "status",
  start: "start",
  end: "end",
  overbooked: "overbooked",
  comment: "comment",
  schedule: "schedule.reference",
  "schedule.reference": "schedule.reference",
  ...concept("appointmentType", "appointmentType"),
  ...concept("serviceCategory.*", "serviceCategories.*"),
  ...concept("serviceType.*", "serviceTypes.*"),
  ...concept("specialty.*", "specialties.*"),
  ...elements("identifier.*", "identifiers.*", IDENTIFIER_KEYS),
  "identifier.*.type": "identifiers.*.type",
};
