import { stripNulls } from "@/modules/shared/entities/fhir";
import {
  addressFromFhir,
  addressToFhir,
  codeableConceptFromFhir,
  codeableConceptToFhir,
  contactPointFromFhir,
  contactPointToFhir,
  humanNameFromFhir,
  humanNameToFhir,
  identifierFromFhir,
  identifierToFhir,
  listToFhir,
  referenceFromFhir,
  referenceToFhir,
} from "@/modules/shared/server/fhir/mappers";
import { compact } from "@/modules/shared/entities/fhir";
import { emptyAddress } from "@/modules/shared/entities/fhir";
import { type Organization, type OrganizationTreeNode, type TOrganizationForm } from "../../../entities/organization";
import { idFromReference } from "@/modules/shared/server/fhir/hierarchy";
import type { ListOrganizationsQuery } from "../../domain/organizations.service";
import type { OrganizationNode, OrganizationTreeRecord } from "./organization.documents";

/**
 * FHIR R4 Organization <-> our Organization. All FHIR knowledge for this resource is here: element
 * names, which elements are lists, and how the datatypes map (see shared/server/fhir/mappers).
 */

/** From a FHIR Organization to our model. Missing values become empty, never `null`. */
export function toOrganization(raw: OrganizationNode): Organization {
  const node = stripNulls(raw);
  return {
    id: node.id,
    lastUpdated: node.meta?.lastUpdated ?? undefined,
    name: node.name ?? "",
    // FHIR leaves `active` unset when unknown; a record without it is treated as active.
    active: node.active ?? true,
    types: (node.type ?? []).map(codeableConceptFromFhir),
    aliases: (node.alias ?? []).map((value) => ({ value })),
    partOf: referenceFromFhir(node.partOf),
    endpoints: (node.endpoint ?? []).map((endpoint) => referenceFromFhir(endpoint)),
    identifiers: (node.identifier ?? []).map(identifierFromFhir),
    telecoms: (node.telecom ?? []).map(contactPointFromFhir),
    addresses: (node.address ?? []).map(addressFromFhir),
    contacts: (node.contact ?? []).map((contact) => ({
      purpose: codeableConceptFromFhir(contact.purpose),
      name: humanNameFromFhir(contact.name ?? {}),
      telecoms: (contact.telecom ?? []).map(contactPointFromFhir),
      address: contact.address ? addressFromFhir(contact.address) : emptyAddress(),
    })),
  };
}

/**
 * From our model to the FHIR elements, ONLY the filled-in ones (a FHIR server refuses empty strings,
 * empty lists and empty objects). `name` is always present: it is required.
 */
function toFhirElements(form: TOrganizationForm): Record<string, unknown> {
  const referenceDisplay = referenceToFhir(form.partOf);
  return compact({
    name: form.name,
    active: form.active,
    alias: form.aliases.map((alias) => alias.value),
    type: listToFhir(form.types, codeableConceptToFhir),
    partOf: referenceDisplay,
    endpoint: listToFhir(form.endpoints, referenceToFhir),
    identifier: listToFhir(form.identifiers, identifierToFhir),
    telecom: listToFhir(form.telecoms, contactPointToFhir),
    address: listToFhir(form.addresses, addressToFhir),
    contact: listToFhir(form.contacts, (contact) =>
      compact({
        purpose: codeableConceptToFhir(contact.purpose),
        name: humanNameToFhir(contact.name),
        telecom: listToFhir(contact.telecoms, contactPointToFhir),
        address: addressToFhir(contact.address),
      }),
    ),
  }) as Record<string, unknown>;
}

/** The elements the form edits. On an update, one that is empty must be cleared on the server, not left alone. */
const EDITABLE_ELEMENTS = ["name", "active", "alias", "type", "partOf", "endpoint", "identifier", "telecom", "address", "contact"] as const;

/** From a create command to the FHIR Organization the gateway accepts (`FhirOrganizationInput`). */
export function toFhirInput(form: TOrganizationForm): Record<string, unknown> {
  return toFhirElements(form);
}

/**
 * From the edited form to a merge-patch (`FhirOrganizationPatchInput`): every element the form edits is
 * sent, and the ones now empty are sent as `null`, which removes them from the record (an element that is
 * left out would stay as it was, so a cleared field would silently come back).
 */
export function toFhirPatch(form: TOrganizationForm): Record<string, unknown> {
  const elements = toFhirElements(form);
  return Object.fromEntries(EDITABLE_ELEMENTS.map((key) => [key, elements[key] ?? null]));
}

/** FHIR `_sort` value for our sort rule: "name", "-name", "_lastUpdated", "-_lastUpdated". */
export function toFhirSort(sort: ListOrganizationsQuery["sort"]): string | undefined {
  if (!sort) return undefined;
  const element = sort.field === "lastUpdated" ? "_lastUpdated" : "name";
  return sort.desc ? `-${element}` : element;
}

/** A tree node from a short organization record. The child count is filled in separately, in one request for the page. */
export function toOrganizationTreeNode(record: OrganizationTreeRecord): OrganizationTreeNode {
  const type = record.type?.[0];
  return {
    id: record.id,
    name: record.name ?? record.id,
    active: record.active ?? true,
    type: type?.text ?? type?.coding?.[0]?.display ?? "",
    partOfId: idFromReference(record.partOf?.reference, "Organization"),
    childCount: 0,
  };
}
