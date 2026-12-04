import { compact, stripNulls } from "@/modules/shared/entities/fhir";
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
} from "@/modules/shared/server/fhir/mappers";
import { DAYS_OF_WEEK, type DayOfWeek } from "../../../entities/location";
import type { HealthcareService, THealthcareServiceForm } from "../../../entities/healthcare-service";
import type { ListHealthcareServicesQuery } from "../../domain/healthcare-services.service";
import type { HealthcareServiceNode } from "./healthcare-service.documents";

/** FHIR R4 HealthcareService <-> our HealthcareService. All FHIR knowledge for this resource is here. */

const isDay = (value: string): value is DayOfWeek => (DAYS_OF_WEEK as readonly string[]).includes(value);

/** "08:00:00" -> "08:00" (what a time input holds). */
const toInputTime = (time?: string | null) => (time ?? "").slice(0, 5);
/** "08:00" -> "08:00:00" (a FHIR time). */
const toFhirTime = (time: string) => (time ? `${time}:00` : "");

/** From a FHIR HealthcareService to our model. Missing values become empty, never `null`. */
export function toHealthcareService(raw: HealthcareServiceNode): HealthcareService {
  const node = stripNulls(raw);
  const concepts = (list?: Parameters<typeof codeableConceptFromFhir>[0][] | null) => (list ?? []).map(codeableConceptFromFhir);
  const references = (list?: Parameters<typeof referenceFromFhir>[0][] | null) => (list ?? []).map((item) => referenceFromFhir(item));
  return {
    id: node.id,
    lastUpdated: node.meta?.lastUpdated ?? undefined,
    name: node.name ?? "",
    // FHIR treats a record without `active` as "not stated"; the form shows it as active.
    active: node.active ?? true,
    comment: node.comment ?? "",
    extraDetails: node.extraDetails ?? "",
    appointmentRequired: node.appointmentRequired ?? false,
    providedBy: referenceFromFhir(node.providedBy),
    categories: concepts(node.category),
    types: concepts(node.type),
    specialties: concepts(node.specialty),
    programs: concepts(node.program),
    characteristics: concepts(node.characteristic),
    communications: concepts(node.communication),
    referralMethods: concepts(node.referralMethod),
    serviceProvisionCodes: concepts(node.serviceProvisionCode),
    eligibility: (node.eligibility ?? []).map((row) => ({ code: codeableConceptFromFhir(row.code), comment: row.comment ?? "" })),
    locations: references(node.location),
    coverageAreas: references(node.coverageArea),
    identifiers: (node.identifier ?? []).map(identifierFromFhir),
    telecoms: (node.telecom ?? []).map(contactPointFromFhir),
    availableTimes: (node.availableTime ?? []).map((row) => ({
      daysOfWeek: (row.daysOfWeek ?? []).filter(isDay),
      allDay: row.allDay ?? false,
      startTime: toInputTime(row.availableStartTime),
      endTime: toInputTime(row.availableEndTime),
    })),
    notAvailable: (node.notAvailable ?? []).map((row) => ({ description: row.description ?? "", during: periodFromFhir(row.during) })),
    availabilityExceptions: node.availabilityExceptions ?? "",
    endpoints: references(node.endpoint),
  };
}

/** Only the filled-in FHIR elements (a FHIR server refuses empty strings, lists and objects). */
function toFhirElements(form: THealthcareServiceForm): Record<string, unknown> {
  return compact({
    name: form.name,
    // `false` is information, not emptiness: a service marked inactive must say so.
    active: form.active,
    comment: form.comment,
    extraDetails: form.extraDetails,
    appointmentRequired: form.appointmentRequired,
    providedBy: referenceToFhir(form.providedBy),
    category: listToFhir(form.categories, codeableConceptToFhir),
    type: listToFhir(form.types, codeableConceptToFhir),
    specialty: listToFhir(form.specialties, codeableConceptToFhir),
    program: listToFhir(form.programs, codeableConceptToFhir),
    characteristic: listToFhir(form.characteristics, codeableConceptToFhir),
    communication: listToFhir(form.communications, codeableConceptToFhir),
    referralMethod: listToFhir(form.referralMethods, codeableConceptToFhir),
    serviceProvisionCode: listToFhir(form.serviceProvisionCodes, codeableConceptToFhir),
    eligibility: listToFhir(form.eligibility, (row) => compact({ code: codeableConceptToFhir(row.code), comment: row.comment })),
    location: listToFhir(form.locations, referenceToFhir),
    coverageArea: listToFhir(form.coverageAreas, referenceToFhir),
    identifier: listToFhir(form.identifiers, identifierToFhir),
    telecom: listToFhir(form.telecoms, contactPointToFhir),
    availableTime: listToFhir(form.availableTimes, (row) =>
      compact({
        daysOfWeek: row.daysOfWeek,
        // An all-day row has no times.
        ...(row.allDay ? { allDay: true } : { availableStartTime: toFhirTime(row.startTime), availableEndTime: toFhirTime(row.endTime) }),
      }),
    ),
    notAvailable: listToFhir(form.notAvailable, (row) => compact({ description: row.description, during: periodToFhir(row.during) })),
    availabilityExceptions: form.availabilityExceptions,
    endpoint: listToFhir(form.endpoints, referenceToFhir),
  }) as Record<string, unknown>;
}

/** The elements the form edits. On an update, one that is empty must be cleared on the server, not left alone. */
const EDITABLE_ELEMENTS = [
  "name", "active", "comment", "extraDetails", "appointmentRequired", "providedBy", "category", "type", "specialty", "program",
  "characteristic", "communication", "referralMethod", "serviceProvisionCode", "eligibility", "location", "coverageArea",
  "identifier", "telecom", "availableTime", "notAvailable", "availabilityExceptions", "endpoint",
] as const;

export const toFhirInput = (form: THealthcareServiceForm): Record<string, unknown> => toFhirElements(form);

/** A merge-patch: every edited element is sent, and the ones now empty as `null`, which removes them. */
export function toFhirPatch(form: THealthcareServiceForm): Record<string, unknown> {
  const elements = toFhirElements(form);
  return Object.fromEntries(EDITABLE_ELEMENTS.map((key) => [key, elements[key] ?? null]));
}

/** FHIR `_sort` value for our sort rule. */
export function toFhirSort(sort: ListHealthcareServicesQuery["sort"]): string | undefined {
  if (!sort) return undefined;
  const element = sort.field === "lastUpdated" ? "_lastUpdated" : "name";
  return sort.desc ? `-${element}` : element;
}
