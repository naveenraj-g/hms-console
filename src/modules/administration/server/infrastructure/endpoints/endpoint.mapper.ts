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
} from "@/modules/shared/server/fhir/mappers";
import { ENDPOINT_STATUSES, type Endpoint, type TEndpointForm } from "../../../entities/endpoint";
import type { EndpointSortField } from "../../domain/endpoints.service";
import type { EndpointNode } from "./endpoint.nodes";

/** FHIR R4 Endpoint <-> our Endpoint. All FHIR knowledge for this resource is here. */

const isStatus = (value?: string | null): value is TEndpointForm["status"] => (ENDPOINT_STATUSES as readonly string[]).includes(value ?? "");

/** From a FHIR Endpoint to our model. Missing values become empty, never `null`. */
export function toEndpoint(raw: EndpointNode): Endpoint {
  const node = stripNulls(raw);
  return {
    id: node.id,
    lastUpdated: node.meta?.lastUpdated ?? undefined,
    name: node.name ?? "",
    status: isStatus(node.status) ? node.status : "active",
    connectionType: { system: node.connectionType?.system ?? "", code: node.connectionType?.code ?? "", display: node.connectionType?.display ?? "" },
    payloadTypes: (node.payloadType ?? []).map(codeableConceptFromFhir),
    payloadMimeTypes: (node.payloadMimeType ?? []).map((value) => ({ value })),
    address: node.address ?? "",
    headers: (node.header ?? []).map((value) => ({ value })),
    managingOrganization: referenceFromFhir(node.managingOrganization),
    contacts: (node.contact ?? []).map(contactPointFromFhir),
    identifiers: (node.identifier ?? []).map(identifierFromFhir),
    period: periodFromFhir(node.period),
  };
}

/** Only the filled-in FHIR elements (a FHIR server refuses empty strings, lists and objects). */
function toFhirElements(form: TEndpointForm): Record<string, unknown> {
  const { system, code, display } = form.connectionType;
  return compact({
    name: form.name,
    status: form.status,
    connectionType: { system, code, display },
    payloadType: listToFhir(form.payloadTypes, codeableConceptToFhir),
    payloadMimeType: form.payloadMimeTypes.map((mime) => mime.value),
    address: form.address,
    header: form.headers.map((header) => header.value),
    managingOrganization: referenceToFhir(form.managingOrganization),
    contact: listToFhir(form.contacts, contactPointToFhir),
    identifier: listToFhir(form.identifiers, identifierToFhir),
    period: periodToFhir(form.period),
  }) as Record<string, unknown>;
}

/** The elements the form edits. On an update, one that is empty must be cleared on the server, not left alone. */
const EDITABLE_ELEMENTS = ["name", "status", "connectionType", "payloadType", "payloadMimeType", "address", "header", "managingOrganization", "contact", "identifier", "period"] as const;

export const toFhirInput = (form: TEndpointForm): Record<string, unknown> => toFhirElements(form);

/** A merge-patch: every edited element is sent, and the ones now empty as `null`, which removes them. */
export function toFhirPatch(form: TEndpointForm): Record<string, unknown> {
  const elements = toFhirElements(form);
  return Object.fromEntries(EDITABLE_ELEMENTS.map((key) => [key, elements[key] ?? null]));
}

/** The FHIR search parameters for a list query: name contains the text, status is any of the chosen ones. */
export function searchParams(query: ListQuery<EndpointSortField>): SearchParam[] {
  const params: SearchParam[] = [];
  if (query.search) params.push({ name: "name:contains", value: query.search });
  const statuses = (query.filters.status ?? []).filter((status) => (ENDPOINT_STATUSES as readonly string[]).includes(status));
  // Several values separated by a comma mean "any of them" in FHIR search.
  if (statuses.length > 0) params.push({ name: "status", value: statuses.join(",") });
  return params;
}

export const sortParam = (sort: ListQuery<EndpointSortField>["sort"]) => toSortParam(sort, { name: "name", lastUpdated: "_lastUpdated" });

/** Where FHIR errors that name an element land on the form (`*` = list index). Anything not listed shows above the form. */
export const FIELD_MAP: Record<string, string> = {
  name: "name",
  status: "status",
  address: "address",
  connectionType: "connectionType.code",
  "connectionType.code": "connectionType.code",
  "connectionType.system": "connectionType.code",
  "payloadType.*": "payloadTypes.*",
  "payloadType.*.text": "payloadTypes.*",
  "payloadType.*.coding.*": "payloadTypes.*",
  "payloadType.*.coding.*.code": "payloadTypes.*",
  "payloadMimeType.*": "payloadMimeTypes.*.value",
  "header.*": "headers.*.value",
  managingOrganization: "managingOrganization.reference",
  "managingOrganization.reference": "managingOrganization.reference",
  ...elements("contact.*", "contacts.*", TELECOM_KEYS),
  ...elements("identifier.*", "identifiers.*", IDENTIFIER_KEYS),
  "identifier.*.type": "identifiers.*.type",
  "period.start": "period.start",
  "period.end": "period.end",
};

