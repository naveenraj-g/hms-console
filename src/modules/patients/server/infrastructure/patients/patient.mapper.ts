import { compact, emptyAddress, emptyHumanName, stripNulls } from "@/modules/shared/entities/fhir";
import { toSortParam, type ListQuery, type SearchParam } from "@/modules/shared/server/fhir/resource-service";
import { ADDRESS_KEYS, IDENTIFIER_KEYS, TELECOM_KEYS, elements } from "@/modules/shared/server/fhir/field-map";
import {
  addressFromFhir,
  addressToFhir,
  codeableConceptFromFhir,
  codeableConceptToFhir,
  contactPointFromFhir,
  contactPointToFhir,
  dateTimeToFhir,
  humanNameFromFhir,
  humanNameToFhir,
  identifierFromFhir,
  identifierToFhir,
  listToFhir,
  periodFromFhir,
  periodToFhir,
  referenceFromFhir,
  referenceToFhir,
} from "@/modules/shared/server/fhir/mappers";
import { ACTIVE_FILTER_VALUES, GENDERS, LINK_TYPES, type Patient, type TPatientForm } from "../../../entities/patient";
import type { PatientSortField } from "../../domain/patients.service";
import type { PatientNode } from "./patient.nodes";

/** FHIR R4 Patient <-> our Patient. All FHIR knowledge for this resource is here. */

const isGender = (value?: string | null): value is (typeof GENDERS)[number] => (GENDERS as readonly string[]).includes(value ?? "");
const isLink = (value?: string | null): value is (typeof LINK_TYPES)[number] => (LINK_TYPES as readonly string[]).includes(value ?? "");

/** From a FHIR Patient to our model. Missing values become empty, never `null`. */
export function toPatient(raw: PatientNode): Patient {
  const node = stripNulls(raw);
  const multiple = node.multipleBirthInteger != null ? "yes" : node.multipleBirthBoolean == null ? "" : node.multipleBirthBoolean ? "yes" : "no";
  return {
    id: node.id,
    lastUpdated: node.meta?.lastUpdated ?? undefined,
    // A record without `active` is shown as active.
    active: node.active ?? true,
    names: (node.name ?? []).map(humanNameFromFhir),
    gender: isGender(node.gender) ? node.gender : "",
    birthDate: node.birthDate ?? "",
    deceased: Boolean(node.deceasedBoolean) || Boolean(node.deceasedDateTime),
    deceasedDateTime: node.deceasedDateTime ?? "",
    multipleBirth: multiple,
    birthOrder: node.multipleBirthInteger != null ? String(node.multipleBirthInteger) : "",
    maritalStatus: codeableConceptFromFhir(node.maritalStatus),
    identifiers: (node.identifier ?? []).map(identifierFromFhir),
    telecoms: (node.telecom ?? []).map(contactPointFromFhir),
    addresses: (node.address ?? []).map(addressFromFhir),
    contacts: (node.contact ?? []).map((row) => ({
      relationships: (row.relationship ?? []).map(codeableConceptFromFhir),
      name: row.name ? humanNameFromFhir(row.name) : emptyHumanName(),
      telecoms: (row.telecom ?? []).map(contactPointFromFhir),
      address: row.address ? addressFromFhir(row.address) : emptyAddress(),
      gender: isGender(row.gender) ? row.gender : "",
      organization: referenceFromFhir(row.organization),
      period: periodFromFhir(row.period),
    })),
    communications: (node.communication ?? []).map((row) => ({ language: codeableConceptFromFhir(row.language), preferred: row.preferred ?? false })),
    generalPractitioners: (node.generalPractitioner ?? []).map((item) => referenceFromFhir(item)),
    managingOrganization: referenceFromFhir(node.managingOrganization),
    links: (node.link ?? []).map((row) => ({ other: referenceFromFhir(row.other), type: isLink(row.type) ? row.type : "seealso" })),
  };
}

/** Only the filled-in FHIR elements (a FHIR server refuses empty strings, lists and objects). */
function toFhirElements(form: TPatientForm): Record<string, unknown> {
  return compact({
    // `false` is information, not emptiness: a patient marked inactive must say so.
    active: form.active,
    name: listToFhir(form.names, humanNameToFhir),
    gender: form.gender,
    birthDate: form.birthDate,
    // FHIR keeps either the moment or the fact (`deceased[x]` takes one of them).
    ...(form.deceasedDateTime ? { deceasedDateTime: dateTimeToFhir(form.deceasedDateTime) } : form.deceased ? { deceasedBoolean: true } : {}),
    ...(form.birthOrder ? { multipleBirthInteger: Number(form.birthOrder) } : form.multipleBirth ? { multipleBirthBoolean: form.multipleBirth === "yes" } : {}),
    telecom: listToFhir(form.telecoms, contactPointToFhir),
    address: listToFhir(form.addresses, addressToFhir),
    maritalStatus: codeableConceptToFhir(form.maritalStatus),
    identifier: listToFhir(form.identifiers, identifierToFhir),
    contact: listToFhir(form.contacts, (row) =>
      compact({
        relationship: listToFhir(row.relationships, codeableConceptToFhir),
        name: humanNameToFhir(row.name),
        telecom: listToFhir(row.telecoms, contactPointToFhir),
        address: addressToFhir(row.address),
        gender: row.gender,
        organization: referenceToFhir(row.organization),
        period: periodToFhir(row.period),
      }),
    ),
    communication: listToFhir(form.communications, (row) => compact({ language: codeableConceptToFhir(row.language), preferred: row.preferred })),
    generalPractitioner: listToFhir(form.generalPractitioners, referenceToFhir),
    managingOrganization: referenceToFhir(form.managingOrganization),
    link: listToFhir(form.links, (row) => compact({ other: referenceToFhir(row.other), type: row.type })),
  }) as Record<string, unknown>;
}

/** The elements the form edits, including both `deceased[x]` and `multipleBirth[x]` variants so switching one for the other clears the old one. */
const EDITABLE_ELEMENTS = [
  "active", "name", "gender", "birthDate", "deceasedBoolean", "deceasedDateTime", "multipleBirthBoolean", "multipleBirthInteger",
  "telecom", "address", "maritalStatus", "identifier", "contact", "communication", "generalPractitioner", "managingOrganization", "link",
] as const;

export const toFhirInput = (form: TPatientForm): Record<string, unknown> => toFhirElements(form);

/** A merge-patch: every edited element is sent, and the ones now empty as `null`, which removes them. */
export function toFhirPatch(form: TPatientForm): Record<string, unknown> {
  const elements = toFhirElements(form);
  return Object.fromEntries(EDITABLE_ELEMENTS.map((key) => [key, elements[key] ?? null]));
}

/**
 * One search box for name and ID. Text with a digit is an identifier (the medical record number, an exact match);
 * anything else is a name, where `name` matches any part of any name, so "contains" finds a patient by a few letters.
 */
export function searchParams(query: ListQuery<PatientSortField>): SearchParam[] {
  const params: SearchParam[] = [];
  const text = query.search.replace(/[|,$]/g, " ").trim();
  if (text) params.push(/\d/.test(text) ? { name: "identifier", value: text } : { name: "name:contains", value: text });
  const active = (query.filters.active ?? []).filter((value) => (ACTIVE_FILTER_VALUES as readonly string[]).includes(value));
  // Both values chosen is the same as no filter.
  if (active.length === 1) params.push({ name: "active", value: active[0] });
  const genders = (query.filters.gender ?? []).filter((value) => (GENDERS as readonly string[]).includes(value));
  if (genders.length > 0) params.push({ name: "gender", value: genders.join(",") });
  return params;
}

export const sortParam = (sort: ListQuery<PatientSortField>["sort"]) => toSortParam(sort, { name: "family", birthDate: "birthdate", lastUpdated: "_lastUpdated" });

const concept = (fhir: string, form: string): Record<string, string> => ({
  [`${fhir}`]: form,
  [`${fhir}.text`]: form,
  [`${fhir}.coding.*`]: form,
  [`${fhir}.coding.*.code`]: form,
});

/** Where FHIR errors that name an element land on the form (`*` = list index). Anything not listed shows above the form. */
export const FIELD_MAP: Record<string, string> = {
  active: "active",
  gender: "gender",
  birthDate: "birthDate",
  deceasedBoolean: "deceased",
  deceasedDateTime: "deceasedDateTime",
  multipleBirthBoolean: "multipleBirth",
  multipleBirthInteger: "birthOrder",
  ...elements("name.*", "names.*", ["use", "text", "family", "given", "prefix", "suffix", "period.start", "period.end"]),
  "name.*.given.*": "names.*.given",
  "name.*.prefix.*": "names.*.prefix",
  "name.*.suffix.*": "names.*.suffix",
  ...elements("telecom.*", "telecoms.*", TELECOM_KEYS),
  ...elements("address.*", "addresses.*", ADDRESS_KEYS),
  "address.*.line": "addresses.*.line",
  "address.*.line.*": "addresses.*.line",
  ...concept("maritalStatus", "maritalStatus"),
  ...elements("identifier.*", "identifiers.*", IDENTIFIER_KEYS),
  "identifier.*.type": "identifiers.*.type",
  "contact.*.relationship.*": "contacts.*.relationships.*",
  "contact.*.relationship.*.coding.*.code": "contacts.*.relationships.*",
  ...elements("contact.*.name", "contacts.*.name", ["use", "text", "family", "given", "prefix", "suffix"]),
  ...elements("contact.*.telecom.*", "contacts.*.telecoms.*", TELECOM_KEYS),
  ...elements("contact.*.address", "contacts.*.address", ADDRESS_KEYS),
  "contact.*.address.line": "contacts.*.address.line",
  "contact.*.address.line.*": "contacts.*.address.line",
  "contact.*.gender": "contacts.*.gender",
  "contact.*.organization": "contacts.*.organization.reference",
  "contact.*.organization.reference": "contacts.*.organization.reference",
  "contact.*.period.start": "contacts.*.period.start",
  "contact.*.period.end": "contacts.*.period.end",
  "communication.*.language": "communications.*.language",
  "communication.*.language.coding.*.code": "communications.*.language",
  "communication.*.preferred": "communications.*.preferred",
  "generalPractitioner.*": "generalPractitioners.*.reference",
  "generalPractitioner.*.reference": "generalPractitioners.*.reference",
  managingOrganization: "managingOrganization.reference",
  "managingOrganization.reference": "managingOrganization.reference",
  "link.*.other": "links.*.other.reference",
  "link.*.other.reference": "links.*.other.reference",
  "link.*.type": "links.*.type",
};
