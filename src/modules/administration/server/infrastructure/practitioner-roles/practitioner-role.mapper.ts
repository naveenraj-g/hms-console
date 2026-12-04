import { compact, stripNulls } from "@/modules/shared/entities/fhir";
import { toSortParam, type ListQuery, type SearchParam } from "@/modules/shared/server/fhir/resource-service";
import { IDENTIFIER_KEYS, TELECOM_KEYS, elements } from "@/modules/shared/server/fhir/field-map";
import {
  codeableConceptFromFhir,
  codeableConceptToFhir,
  contactPointFromFhir,
  contactPointToFhir,
  identifierFromFhir,
  identifierToFhir,
  listToFhir,
  periodFromFhir,
  periodToFhir,
  referenceFromFhir,
  referenceToFhir,
  timeFromFhir,
  timeToFhir,
} from "@/modules/shared/server/fhir/mappers";
import { DAYS_OF_WEEK, type DayOfWeek } from "../../../entities/location";
import { ACTIVE_FILTER_VALUES } from "../../../entities/practitioner";
import type { PractitionerRole, TPractitionerRoleForm } from "../../../entities/practitioner-role";
import type { PractitionerRoleSortField } from "../../domain/practitioner-roles.service";
import type { PractitionerRoleNode } from "./practitioner-role.nodes";

/** FHIR R4 PractitionerRole <-> our PractitionerRole. All FHIR knowledge for this resource is here. */

const isDay = (value: string): value is DayOfWeek => (DAYS_OF_WEEK as readonly string[]).includes(value);

/** From a FHIR PractitionerRole to our model. Missing values become empty, never `null`. */
export function toPractitionerRole(raw: PractitionerRoleNode): PractitionerRole {
  const node = stripNulls(raw);
  const concepts = (list?: Parameters<typeof codeableConceptFromFhir>[0][] | null) => (list ?? []).map(codeableConceptFromFhir);
  const references = (list?: Parameters<typeof referenceFromFhir>[0][] | null) => (list ?? []).map((item) => referenceFromFhir(item));
  return {
    id: node.id,
    lastUpdated: node.meta?.lastUpdated ?? undefined,
    active: node.active ?? true,
    period: periodFromFhir(node.period),
    practitioner: referenceFromFhir(node.practitioner),
    organization: referenceFromFhir(node.organization),
    codes: concepts(node.code),
    specialties: concepts(node.specialty),
    locations: references(node.location),
    healthcareServices: references(node.healthcareService),
    telecoms: (node.telecom ?? []).map(contactPointFromFhir),
    identifiers: (node.identifier ?? []).map(identifierFromFhir),
    availableTimes: (node.availableTime ?? []).map((row) => ({
      daysOfWeek: (row.daysOfWeek ?? []).filter(isDay),
      allDay: row.allDay ?? false,
      startTime: timeFromFhir(row.availableStartTime),
      endTime: timeFromFhir(row.availableEndTime),
    })),
    notAvailable: (node.notAvailable ?? []).map((row) => ({ description: row.description ?? "", during: periodFromFhir(row.during) })),
    availabilityExceptions: node.availabilityExceptions ?? "",
    endpoints: references(node.endpoint),
  };
}

/** Only the filled-in FHIR elements (a FHIR server refuses empty strings, lists and objects). */
function toFhirElements(form: TPractitionerRoleForm): Record<string, unknown> {
  return compact({
    // `false` is information, not emptiness.
    active: form.active,
    period: periodToFhir(form.period),
    practitioner: referenceToFhir(form.practitioner),
    organization: referenceToFhir(form.organization),
    code: listToFhir(form.codes, codeableConceptToFhir),
    specialty: listToFhir(form.specialties, codeableConceptToFhir),
    location: listToFhir(form.locations, referenceToFhir),
    healthcareService: listToFhir(form.healthcareServices, referenceToFhir),
    telecom: listToFhir(form.telecoms, contactPointToFhir),
    identifier: listToFhir(form.identifiers, identifierToFhir),
    availableTime: listToFhir(form.availableTimes, (row) =>
      compact({
        daysOfWeek: row.daysOfWeek,
        // An all-day row has no times.
        ...(row.allDay ? { allDay: true } : { availableStartTime: timeToFhir(row.startTime), availableEndTime: timeToFhir(row.endTime) }),
      }),
    ),
    notAvailable: listToFhir(form.notAvailable, (row) => compact({ description: row.description, during: periodToFhir(row.during) })),
    availabilityExceptions: form.availabilityExceptions,
    endpoint: listToFhir(form.endpoints, referenceToFhir),
  }) as Record<string, unknown>;
}

const EDITABLE_ELEMENTS = [
  "active", "period", "practitioner", "organization", "code", "specialty", "location", "healthcareService", "telecom",
  "identifier", "availableTime", "notAvailable", "availabilityExceptions", "endpoint",
] as const;

export const toFhirInput = (form: TPractitionerRoleForm): Record<string, unknown> => toFhirElements(form);

/** A merge-patch: every edited element is sent, and the ones now empty as `null`, which removes them. */
export function toFhirPatch(form: TPractitionerRoleForm): Record<string, unknown> {
  const elements = toFhirElements(form);
  return Object.fromEntries(EDITABLE_ELEMENTS.map((key) => [key, elements[key] ?? null]));
}

/**
 * A role has no name to search, so the search box is not used. Filters: `active`, and references the
 * table can later offer ("roles of this practitioner").
 */
export function searchParams(query: ListQuery<PractitionerRoleSortField>): SearchParam[] {
  const params: SearchParam[] = [];
  const active = (query.filters.active ?? []).filter((value) => (ACTIVE_FILTER_VALUES as readonly string[]).includes(value));
  if (active.length === 1) params.push({ name: "active", value: active[0] });
  return params;
}

export const sortParam = (sort: ListQuery<PractitionerRoleSortField>["sort"]) => toSortParam(sort, { lastUpdated: "_lastUpdated" });

const concept = (fhir: string, form: string): Record<string, string> => ({
  [`${fhir}.*`]: `${form}.*`,
  [`${fhir}.*.text`]: `${form}.*`,
  [`${fhir}.*.coding.*`]: `${form}.*`,
  [`${fhir}.*.coding.*.code`]: `${form}.*`,
});
const reference = (fhir: string, form: string): Record<string, string> => ({
  [`${fhir}.*`]: `${form}.*.reference`,
  [`${fhir}.*.reference`]: `${form}.*.reference`,
});

/** Where FHIR errors that name an element land on the form (`*` = list index). Anything not listed shows above the form. */
export const FIELD_MAP: Record<string, string> = {
  active: "active",
  "period.start": "period.start",
  "period.end": "period.end",
  practitioner: "practitioner.reference",
  "practitioner.reference": "practitioner.reference",
  organization: "organization.reference",
  "organization.reference": "organization.reference",
  ...concept("code", "codes"),
  ...concept("specialty", "specialties"),
  ...reference("location", "locations"),
  ...reference("healthcareService", "healthcareServices"),
  ...reference("endpoint", "endpoints"),
  ...elements("telecom.*", "telecoms.*", TELECOM_KEYS),
  ...elements("identifier.*", "identifiers.*", IDENTIFIER_KEYS),
  "identifier.*.type": "identifiers.*.type",
  "availableTime.*.daysOfWeek": "availableTimes.*.daysOfWeek",
  "availableTime.*.daysOfWeek.*": "availableTimes.*.daysOfWeek",
  "availableTime.*.allDay": "availableTimes.*.allDay",
  "availableTime.*.availableStartTime": "availableTimes.*.startTime",
  "availableTime.*.availableEndTime": "availableTimes.*.endTime",
  "notAvailable.*.description": "notAvailable.*.description",
  "notAvailable.*.during.start": "notAvailable.*.during.start",
  "notAvailable.*.during.end": "notAvailable.*.during.end",
  availabilityExceptions: "availabilityExceptions",
};
