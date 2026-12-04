import { compact, emptyIdentifier, stripNulls } from "@/modules/shared/entities/fhir";
import { toSortParam, type ListQuery, type SearchParam } from "@/modules/shared/server/fhir/resource-service";
import { IDENTIFIER_KEYS, elements } from "@/modules/shared/server/fhir/field-map";
import {
  codeableConceptFromFhir,
  codeableConceptToFhir,
  dateTimeToFhir,
  identifierFromFhir,
  identifierToFhir,
  listToFhir,
  periodFromFhir,
  periodToFhir,
  referenceFromFhir,
  referenceToFhir,
} from "@/modules/shared/server/fhir/mappers";
import { DOCUMENT_STATUSES, RELATION_CODES, type DocumentReference, type TDocumentReferenceForm } from "../../../entities/document-reference";
import type { DocumentReferenceSortField } from "../../domain/document-references.service";
import type { DocumentReferenceNode } from "./document-reference.nodes";

/** FHIR R4 DocumentReference <-> our DocumentReference. All FHIR knowledge for this resource is here. */

const isStatus = (value?: string | null): value is TDocumentReferenceForm["status"] => (DOCUMENT_STATUSES as readonly string[]).includes(value ?? "");
const isRelation = (value?: string | null): value is (typeof RELATION_CODES)[number] => (RELATION_CODES as readonly string[]).includes(value ?? "");

/** From a FHIR DocumentReference to our model. Missing values become empty, never `null`. */
export function toDocumentReference(raw: DocumentReferenceNode): DocumentReference {
  const node = stripNulls(raw);
  const context = node.context;
  const concepts = (list?: Parameters<typeof codeableConceptFromFhir>[0][] | null) => (list ?? []).map(codeableConceptFromFhir);
  const references = (list?: Parameters<typeof referenceFromFhir>[0][] | null) => (list ?? []).map((item) => referenceFromFhir(item));
  return {
    id: node.id,
    lastUpdated: node.meta?.lastUpdated ?? undefined,
    status: isStatus(node.status) ? node.status : "current",
    type: codeableConceptFromFhir(node.type),
    categories: concepts(node.category),
    subject: referenceFromFhir(node.subject),
    date: node.date ?? "",
    description: node.description ?? "",
    authors: references(node.author),
    authenticator: referenceFromFhir(node.authenticator),
    custodian: referenceFromFhir(node.custodian),
    masterIdentifier: node.masterIdentifier ? identifierFromFhir(node.masterIdentifier) : emptyIdentifier(),
    identifiers: (node.identifier ?? []).map(identifierFromFhir),
    relatesTo: (node.relatesTo ?? []).map((row) => ({ code: isRelation(row.code) ? row.code : "replaces", target: referenceFromFhir(row.target) })),
    securityLabels: concepts(node.securityLabel),
    content: (node.content ?? []).map((row) => ({
      attachment: {
        contentType: row.attachment?.contentType ?? "",
        language: row.attachment?.language ?? "",
        url: row.attachment?.url ?? "",
        title: row.attachment?.title ?? "",
        creation: row.attachment?.creation ?? "",
        size: row.attachment?.size == null ? "" : String(row.attachment.size),
        hash: row.attachment?.hash ?? "",
      },
      format: { system: row.format?.system ?? "", code: row.format?.code ?? "", display: row.format?.display ?? "" },
    })),
    context: {
      encounters: references(context?.encounter),
      events: concepts(context?.event),
      period: periodFromFhir(context?.period),
      facilityType: codeableConceptFromFhir(context?.facilityType),
      practiceSetting: codeableConceptFromFhir(context?.practiceSetting),
      sourcePatientInfo: referenceFromFhir(context?.sourcePatientInfo),
      related: references(context?.related),
    },
  };
}

/** Only the filled-in FHIR elements (a FHIR server refuses empty strings, lists and objects). */
function toFhirElements(form: TDocumentReferenceForm): Record<string, unknown> {
  const context = form.context;
  return compact({
    masterIdentifier: identifierToFhir(form.masterIdentifier),
    identifier: listToFhir(form.identifiers, identifierToFhir),
    status: form.status,
    type: codeableConceptToFhir(form.type),
    category: listToFhir(form.categories, codeableConceptToFhir),
    subject: referenceToFhir(form.subject),
    date: form.date ? dateTimeToFhir(form.date) : undefined,
    author: listToFhir(form.authors, referenceToFhir),
    authenticator: referenceToFhir(form.authenticator),
    custodian: referenceToFhir(form.custodian),
    relatesTo: listToFhir(form.relatesTo, (row) => compact({ code: row.code, target: referenceToFhir(row.target) })),
    description: form.description,
    securityLabel: listToFhir(form.securityLabels, codeableConceptToFhir),
    content: listToFhir(form.content, (row) =>
      compact({
        attachment: compact({
          contentType: row.attachment.contentType,
          language: row.attachment.language,
          url: row.attachment.url,
          size: row.attachment.size ? Number(row.attachment.size) : undefined,
          hash: row.attachment.hash,
          title: row.attachment.title,
          creation: row.attachment.creation ? dateTimeToFhir(row.attachment.creation) : undefined,
        }),
        format: compact({ system: row.format.system, code: row.format.code, display: row.format.display }),
      }),
    ),
    context: compact({
      encounter: listToFhir(context.encounters, referenceToFhir),
      event: listToFhir(context.events, codeableConceptToFhir),
      period: periodToFhir(context.period),
      facilityType: codeableConceptToFhir(context.facilityType),
      practiceSetting: codeableConceptToFhir(context.practiceSetting),
      sourcePatientInfo: referenceToFhir(context.sourcePatientInfo),
      related: listToFhir(context.related, referenceToFhir),
    }),
  }) as Record<string, unknown>;
}

const EDITABLE_ELEMENTS = [
  "masterIdentifier", "identifier", "status", "type", "category", "subject", "date", "author", "authenticator", "custodian",
  "relatesTo", "description", "securityLabel", "content", "context",
] as const;

export const toFhirInput = (form: TDocumentReferenceForm): Record<string, unknown> => toFhirElements(form);

/** A merge-patch: every edited element is sent, and the ones now empty as `null`, which removes them. */
export function toFhirPatch(form: TDocumentReferenceForm): Record<string, unknown> {
  const elements = toFhirElements(form);
  return Object.fromEntries(EDITABLE_ELEMENTS.map((key) => [key, elements[key] ?? null]));
}

/** `description` contains the typed text; filters: status, and the patient the document is about. */
export function searchParams(query: ListQuery<DocumentReferenceSortField>): SearchParam[] {
  const params: SearchParam[] = [];
  if (query.search) params.push({ name: "description:contains", value: query.search });
  const statuses = (query.filters.status ?? []).filter((value) => (DOCUMENT_STATUSES as readonly string[]).includes(value));
  if (statuses.length > 0) params.push({ name: "status", value: statuses.join(",") });
  // Only a link to a patient is accepted: the value comes from the URL.
  const patients = (query.filters.patient ?? []).filter((value) => /^Patient\/[A-Za-z0-9\-.]{1,64}$/.test(value));
  if (patients.length > 0) params.push({ name: "patient", value: patients.join(",") });
  return params;
}

export const sortParam = (sort: ListQuery<DocumentReferenceSortField>["sort"]) => toSortParam(sort, { date: "date", lastUpdated: "_lastUpdated" });

const concept = (fhir: string, form: string): Record<string, string> => ({
  [fhir]: form,
  [`${fhir}.text`]: form,
  [`${fhir}.coding.*`]: form,
  [`${fhir}.coding.*.code`]: form,
});
const reference = (fhir: string, form: string): Record<string, string> => ({
  [fhir]: `${form}.reference`,
  [`${fhir}.reference`]: `${form}.reference`,
});

/** Where FHIR errors that name an element land on the form (`*` = list index). Anything not listed shows above the form. */
export const FIELD_MAP: Record<string, string> = {
  status: "status",
  date: "date",
  description: "description",
  ...concept("type", "type"),
  ...concept("category.*", "categories.*"),
  ...reference("subject", "subject"),
  ...reference("author.*", "authors.*"),
  ...reference("authenticator", "authenticator"),
  ...reference("custodian", "custodian"),
  ...elements("masterIdentifier", "masterIdentifier", IDENTIFIER_KEYS),
  ...elements("identifier.*", "identifiers.*", IDENTIFIER_KEYS),
  "identifier.*.type": "identifiers.*.type",
  "relatesTo.*.code": "relatesTo.*.code",
  ...reference("relatesTo.*.target", "relatesTo.*.target"),
  ...concept("securityLabel.*", "securityLabels.*"),
  ...elements("content.*.attachment", "content.*.attachment", ["contentType", "language", "url", "size", "hash", "title", "creation"]),
  "content.*.format": "content.*.format.code",
  "content.*.format.code": "content.*.format.code",
  "content.*.format.system": "content.*.format.code",
  ...reference("context.encounter.*", "context.encounters.*"),
  ...concept("context.event.*", "context.events.*"),
  "context.period.start": "context.period.start",
  "context.period.end": "context.period.end",
  ...concept("context.facilityType", "context.facilityType"),
  ...concept("context.practiceSetting", "context.practiceSetting"),
  ...reference("context.sourcePatientInfo", "context.sourcePatientInfo"),
  ...reference("context.related.*", "context.related.*"),
};
