import { compact, emptyAddress, stripNulls } from "@/modules/shared/entities/fhir";
import {
  addressFromFhir,
  addressToFhir,
  codeableConceptFromFhir,
  codeableConceptToFhir,
  contactPointFromFhir,
  contactPointToFhir,
  identifierFromFhir,
  identifierToFhir,
  listToFhir,
  referenceFromFhir,
  referenceToFhir,
} from "@/modules/shared/server/fhir/mappers";
import { idFromReference } from "@/modules/shared/server/fhir/hierarchy";
import { DAYS_OF_WEEK, LOCATION_STATUSES, PHYSICAL_TYPE_SYSTEM, type DayOfWeek, type Location, type LocationTreeNode, type TLocationForm } from "../../../entities/location";
import type { ListLocationsQuery } from "../../domain/locations.service";
import type { LocationNode, LocationTreeRecord } from "./location.documents";

/** FHIR R4 Location <-> our Location. All FHIR knowledge for this resource is here. */

const isDay = (value: string): value is DayOfWeek => (DAYS_OF_WEEK as readonly string[]).includes(value);
const isStatus = (value: string | undefined): value is TLocationForm["status"] => (LOCATION_STATUSES as readonly string[]).includes(value ?? "");

/** "08:00:00" -> "08:00" (what a time input holds). */
const toInputTime = (time?: string | null) => (time ?? "").slice(0, 5);
/** "08:00" -> "08:00:00" (a FHIR time). */
const toFhirTime = (time: string) => (time ? `${time}:00` : "");
const toText = (value?: number | null) => (value == null ? "" : String(value));

/** From a FHIR Location to our model. Missing values become empty, never `null`. */
export function toLocation(raw: LocationNode): Location {
  const node = stripNulls(raw);
  return {
    id: node.id,
    lastUpdated: node.meta?.lastUpdated ?? undefined,
    name: node.name ?? "",
    // A record without a status is treated as active.
    status: isStatus(node.status ?? undefined) ? (node.status as TLocationForm["status"]) : "active",
    operationalStatus: { system: node.operationalStatus?.system ?? "", code: node.operationalStatus?.code ?? "", display: node.operationalStatus?.display ?? "" },
    mode: node.mode ?? "",
    description: node.description ?? "",
    types: (node.type ?? []).map(codeableConceptFromFhir),
    physicalType: codeableConceptFromFhir(node.physicalType),
    aliases: (node.alias ?? []).map((value) => ({ value })),
    identifiers: (node.identifier ?? []).map(identifierFromFhir),
    telecoms: (node.telecom ?? []).map(contactPointFromFhir),
    address: node.address ? addressFromFhir(node.address) : emptyAddress(),
    position: { latitude: toText(node.position?.latitude), longitude: toText(node.position?.longitude), altitude: toText(node.position?.altitude) },
    managingOrganization: referenceFromFhir(node.managingOrganization),
    partOf: referenceFromFhir(node.partOf),
    hours: (node.hoursOfOperation ?? []).map((row) => ({
      daysOfWeek: (row.daysOfWeek ?? []).filter(isDay),
      allDay: row.allDay ?? false,
      openingTime: toInputTime(row.openingTime),
      closingTime: toInputTime(row.closingTime),
    })),
    availabilityExceptions: node.availabilityExceptions ?? "",
    endpoints: (node.endpoint ?? []).map((endpoint) => referenceFromFhir(endpoint)),
  };
}

/** Only the filled-in FHIR elements (a FHIR server refuses empty strings, lists and objects). */
function toFhirElements(form: TLocationForm): Record<string, unknown> {
  const { latitude, longitude, altitude } = form.position;
  return compact({
    name: form.name,
    status: form.status,
    operationalStatus: compact({ system: form.operationalStatus.system, code: form.operationalStatus.code, display: form.operationalStatus.display }),
    mode: form.mode,
    description: form.description,
    alias: form.aliases.map((alias) => alias.value),
    type: listToFhir(form.types, codeableConceptToFhir),
    physicalType: codeableConceptToFhir(form.physicalType),
    identifier: listToFhir(form.identifiers, identifierToFhir),
    telecom: listToFhir(form.telecoms, contactPointToFhir),
    address: addressToFhir(form.address),
    // FHIR needs both coordinates or no position at all (the form schema enforces the pair).
    position: latitude && longitude ? { latitude: Number(latitude), longitude: Number(longitude), ...(altitude && { altitude: Number(altitude) }) } : undefined,
    managingOrganization: referenceToFhir(form.managingOrganization),
    partOf: referenceToFhir(form.partOf),
    hoursOfOperation: listToFhir(form.hours, (row) =>
      compact({
        daysOfWeek: row.daysOfWeek,
        // An all-day row has no times.
        ...(row.allDay ? { allDay: true } : { openingTime: toFhirTime(row.openingTime), closingTime: toFhirTime(row.closingTime) }),
      }),
    ),
    availabilityExceptions: form.availabilityExceptions,
    endpoint: listToFhir(form.endpoints, referenceToFhir),
  }) as Record<string, unknown>;
}

/** The elements the form edits. On an update, one that is empty must be cleared on the server, not left alone. */
const EDITABLE_ELEMENTS = [
  "name", "status", "operationalStatus", "mode", "description", "alias", "type", "physicalType", "identifier", "telecom",
  "address", "position", "managingOrganization", "partOf", "hoursOfOperation", "availabilityExceptions", "endpoint",
] as const;

export const toFhirInput = (form: TLocationForm): Record<string, unknown> => toFhirElements(form);

/** A merge-patch: every edited element is sent, and the ones now empty as `null`, which removes them. */
export function toFhirPatch(form: TLocationForm): Record<string, unknown> {
  const elements = toFhirElements(form);
  return Object.fromEntries(EDITABLE_ELEMENTS.map((key) => [key, elements[key] ?? null]));
}

/** FHIR `_sort` value for our sort rule. */
export function toFhirSort(sort: ListLocationsQuery["sort"]): string | undefined {
  if (!sort) return undefined;
  const element = sort.field === "lastUpdated" ? "_lastUpdated" : "name";
  return sort.desc ? `-${element}` : element;
}

/** A tree node from a short location record. The child count is filled in separately, in one request for the page. */
export function toLocationTreeNode(record: LocationTreeRecord): LocationTreeNode {
  const coding = record.physicalType?.coding?.find((item) => item.system === PHYSICAL_TYPE_SYSTEM) ?? record.physicalType?.coding?.[0];
  return {
    id: record.id,
    name: record.name ?? record.id,
    status: record.status ?? "",
    physicalTypeCode: coding?.code ?? "",
    physicalType: record.physicalType?.text ?? coding?.display ?? coding?.code ?? "",
    operationalStatus: record.operationalStatus?.code ?? "",
    partOfId: idFromReference(record.partOf?.reference, "Location"),
    childCount: 0,
  };
}
