import { compact, stripNulls } from "@/modules/shared/entities/fhir";
import { toSortParam, type ListQuery, type SearchParam } from "@/modules/shared/server/fhir/resource-service";
import { ADDRESS_KEYS, IDENTIFIER_KEYS, TELECOM_KEYS, elements } from "@/modules/shared/server/fhir/field-map";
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
  periodFromFhir,
  periodToFhir,
  referenceFromFhir,
  referenceToFhir,
} from "@/modules/shared/server/fhir/mappers";
import { ACTIVE_FILTER_VALUES, GENDERS, type Practitioner, type TPractitionerForm } from "../../../entities/practitioner";
import type { PractitionerSortField } from "../../domain/practitioners.service";
import type { PractitionerNode } from "./practitioner.nodes";

/** FHIR R4 Practitioner <-> our Practitioner. All FHIR knowledge for this resource is here. */

const isGender = (value?: string | null): value is (typeof GENDERS)[number] => (GENDERS as readonly string[]).includes(value ?? "");

/** From a FHIR Practitioner to our model. Missing values become empty, never `null`. */
export function toPractitioner(raw: PractitionerNode): Practitioner {
  const node = stripNulls(raw);
  return {
    id: node.id,
    lastUpdated: node.meta?.lastUpdated ?? undefined,
    // A record without `active` is shown as active.
    active: node.active ?? true,
    names: (node.name ?? []).map(humanNameFromFhir),
    gender: isGender(node.gender) ? node.gender : "",
    birthDate: node.birthDate ?? "",
    telecoms: (node.telecom ?? []).map(contactPointFromFhir),
    addresses: (node.address ?? []).map(addressFromFhir),
    identifiers: (node.identifier ?? []).map(identifierFromFhir),
    qualifications: (node.qualification ?? []).map((row) => ({
      code: codeableConceptFromFhir(row.code),
      issuer: referenceFromFhir(row.issuer),
      period: periodFromFhir(row.period),
      identifiers: (row.identifier ?? []).map(identifierFromFhir),
    })),
    communications: (node.communication ?? []).map(codeableConceptFromFhir),
  };
}

/** Only the filled-in FHIR elements (a FHIR server refuses empty strings, lists and objects). */
function toFhirElements(form: TPractitionerForm): Record<string, unknown> {
  return compact({
    // `false` is information, not emptiness: a practitioner marked inactive must say so.
    active: form.active,
    name: listToFhir(form.names, humanNameToFhir),
    gender: form.gender,
    birthDate: form.birthDate,
    telecom: listToFhir(form.telecoms, contactPointToFhir),
    address: listToFhir(form.addresses, addressToFhir),
    identifier: listToFhir(form.identifiers, identifierToFhir),
    qualification: listToFhir(form.qualifications, (row) =>
      compact({
        identifier: listToFhir(row.identifiers, identifierToFhir),
        code: codeableConceptToFhir(row.code),
        period: periodToFhir(row.period),
        issuer: referenceToFhir(row.issuer),
      }),
    ),
    communication: listToFhir(form.communications, codeableConceptToFhir),
  }) as Record<string, unknown>;
}

const EDITABLE_ELEMENTS = ["active", "name", "gender", "birthDate", "telecom", "address", "identifier", "qualification", "communication"] as const;

export const toFhirInput = (form: TPractitionerForm): Record<string, unknown> => toFhirElements(form);

/** A merge-patch: every edited element is sent, and the ones now empty as `null`, which removes them. */
export function toFhirPatch(form: TPractitionerForm): Record<string, unknown> {
  const elements = toFhirElements(form);
  return Object.fromEntries(EDITABLE_ELEMENTS.map((key) => [key, elements[key] ?? null]));
}

/** `name` matches any part of any name (given, family, prefix...), so "contains" finds a practitioner by a few letters. */
export function searchParams(query: ListQuery<PractitionerSortField>): SearchParam[] {
  const params: SearchParam[] = [];
  if (query.search) params.push({ name: "name:contains", value: query.search });
  const active = (query.filters.active ?? []).filter((value) => (ACTIVE_FILTER_VALUES as readonly string[]).includes(value));
  // Both values chosen is the same as no filter.
  if (active.length === 1) params.push({ name: "active", value: active[0] });
  const genders = (query.filters.gender ?? []).filter((value) => (GENDERS as readonly string[]).includes(value));
  if (genders.length > 0) params.push({ name: "gender", value: genders.join(",") });
  return params;
}

export const sortParam = (sort: ListQuery<PractitionerSortField>["sort"]) => toSortParam(sort, { name: "family", lastUpdated: "_lastUpdated" });

/** Where FHIR errors that name an element land on the form (`*` = list index). Anything not listed shows above the form. */
export const FIELD_MAP: Record<string, string> = {
  active: "active",
  gender: "gender",
  birthDate: "birthDate",
  ...elements("name.*", "names.*", ["use", "text", "family", "given", "prefix", "suffix", "period.start", "period.end"]),
  "name.*.given.*": "names.*.given",
  "name.*.prefix.*": "names.*.prefix",
  "name.*.suffix.*": "names.*.suffix",
  ...elements("telecom.*", "telecoms.*", TELECOM_KEYS),
  ...elements("address.*", "addresses.*", ADDRESS_KEYS),
  "address.*.line": "addresses.*.line",
  "address.*.line.*": "addresses.*.line",
  ...elements("identifier.*", "identifiers.*", IDENTIFIER_KEYS),
  "identifier.*.type": "identifiers.*.type",
  "qualification.*.code": "qualifications.*.code",
  "qualification.*.code.coding.*.code": "qualifications.*.code",
  "qualification.*.issuer": "qualifications.*.issuer.reference",
  "qualification.*.issuer.reference": "qualifications.*.issuer.reference",
  "qualification.*.period.start": "qualifications.*.period.start",
  "qualification.*.period.end": "qualifications.*.period.end",
  "communication.*": "communications.*",
  "communication.*.text": "communications.*",
  "communication.*.coding.*": "communications.*",
  "communication.*.coding.*.code": "communications.*",
};
