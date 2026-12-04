import { z } from "zod";
import {
  CodeableConceptSchema,
  CodingSchema,
  IdentifierSchema,
  PeriodSchema,
  ReferenceSchema,
  emptyCodeableConcept,
  emptyIdentifier,
  emptyPeriod,
  emptyReference,
} from "@/modules/shared/entities/fhir";
import type { TableQueryConfig } from "@/modules/shared/entities/table/search-params";

/**
 * A DocumentReference (a pointer to a document or file about a patient: a lab report, a discharge summary, a scan)
 * as the application sees it: the form model plus the server's id and last-change time. The file itself is not
 * stored here; the attachment holds its address.
 */
export type DocumentReference = TDocumentReferenceForm & {
  id: string;
  /** ISO timestamp of the last change on the FHIR server. */
  lastUpdated?: string;
};

/** FHIR `document-reference-status` (a required binding). */
export const DOCUMENT_STATUSES = ["current", "superseded", "entered-in-error"] as const;
/** FHIR `document-relationship-type`. */
export const RELATION_CODES = ["replaces", "transforms", "signs", "appends"] as const;

export const documentReferencesQueryConfig = {
  pageSizes: [10, 20, 50],
  sortableColumns: ["date", "lastUpdated"],
  // `patient` is a "Patient/<id>" link: lists the documents of one patient.
  filterableColumns: ["status", "patient"],
  defaultSort: [{ id: "date", desc: true }],
  maxSearchLength: 80,
} as const satisfies TableQueryConfig;

const text = (max: number) => z.string().trim().max(max);

/** A date and time as a `datetime-local` input holds it, a full FHIR instant, or empty. */
const dateTime = z
  .string()
  .trim()
  .regex(/^(\d{4}-\d{2}-\d{2}([T ]\d{2}:\d{2}(:\d{2}(\.\d+)?)?(Z|[+-]\d{2}:\d{2})?)?)?$/);

/** The file a document points to. */
const AttachmentSchema = z.object({
  /** MIME type, e.g. "application/pdf". */
  contentType: text(100),
  language: text(20),
  /** Where the file can be fetched. */
  url: text(1000),
  title: text(200),
  creation: dateTime,
  /** Size in bytes. */
  size: z.string().trim().regex(/^\d{0,12}$/),
  /** SHA-1 of the file, base64. */
  hash: text(100),
});
export type Attachment = z.infer<typeof AttachmentSchema>;

/** One representation of the document (the same document can be offered as PDF and as text). */
const ContentSchema = z.object({
  attachment: AttachmentSchema,
  format: CodingSchema,
});
export type DocumentContent = z.infer<typeof ContentSchema>;

/** How this document relates to another one. */
const RelatesToSchema = z.object({ code: z.enum(RELATION_CODES), target: ReferenceSchema });
export type DocumentRelation = z.infer<typeof RelatesToSchema>;

/** What the document was created in the context of. */
const ContextSchema = z.object({
  encounters: z.array(ReferenceSchema).max(10),
  events: z.array(CodeableConceptSchema).max(10),
  period: PeriodSchema,
  facilityType: CodeableConceptSchema,
  practiceSetting: CodeableConceptSchema,
  sourcePatientInfo: ReferenceSchema,
  related: z.array(ReferenceSchema).max(10),
});
export type DocumentContext = z.infer<typeof ContextSchema>;

/** The create and edit form, shared by the browser form and the server action. It covers the whole FHIR R4 DocumentReference. */
export const DocumentReferenceFormSchema = z.object({
  status: z.enum(DOCUMENT_STATUSES),
  type: CodeableConceptSchema,
  categories: z.array(CodeableConceptSchema).max(10),
  /** Who the document is about (a patient, usually). */
  subject: ReferenceSchema,
  /** When the reference was created. */
  date: dateTime,
  description: text(1000),
  authors: z.array(ReferenceSchema).max(10),
  authenticator: ReferenceSchema,
  custodian: ReferenceSchema,
  masterIdentifier: IdentifierSchema,
  identifiers: z.array(IdentifierSchema).max(20),
  relatesTo: z.array(RelatesToSchema).max(10),
  securityLabels: z.array(CodeableConceptSchema).max(10),
  /** The files (at least one). */
  content: z.array(ContentSchema).min(1, "validation.required").max(10),
  context: ContextSchema,
});
export type TDocumentReferenceForm = z.infer<typeof DocumentReferenceFormSchema>;

export const DocumentReferenceUpdateSchema = DocumentReferenceFormSchema.extend({ id: z.string().regex(/^[A-Za-z0-9\-.]{1,64}$/) });
export type TDocumentReferenceUpdate = z.infer<typeof DocumentReferenceUpdateSchema>;

export const emptyAttachment = (): Attachment => ({ contentType: "", language: "", url: "", title: "", creation: "", size: "", hash: "" });
export const emptyDocumentContent = (): DocumentContent => ({ attachment: emptyAttachment(), format: { system: "", code: "", display: "" } });
export const emptyRelation = (): DocumentRelation => ({ code: "replaces", target: emptyReference() });

/** A new document reference: current, with one empty file entry. A function so each form gets fresh arrays. */
export const emptyDocumentReferenceForm = (): TDocumentReferenceForm => ({
  status: "current",
  type: emptyCodeableConcept(),
  categories: [],
  subject: emptyReference(),
  date: "",
  description: "",
  authors: [],
  authenticator: emptyReference(),
  custodian: emptyReference(),
  masterIdentifier: emptyIdentifier(),
  identifiers: [],
  relatesTo: [],
  securityLabels: [],
  content: [emptyDocumentContent()],
  context: {
    encounters: [],
    events: [],
    period: emptyPeriod(),
    facilityType: emptyCodeableConcept(),
    practiceSetting: emptyCodeableConcept(),
    sourcePatientInfo: emptyReference(),
    related: [],
  },
});

/** What the table shows per row (plain strings, ready to render). */
export interface DocumentReferenceRow {
  id: string;
  /** Title of the first file, or the description. */
  title: string;
  type: string;
  subject: string;
  /** The patient as a link ("Patient/12"), empty when the record is about something else. */
  patientId: string;
  author: string;
  /** When the original document was made (the file's creation date); empty when not recorded. */
  recordDate: string;
  /** When the record was added. */
  date: string;
  /** Type of the first file, e.g. "application/pdf". */
  contentType: string;
  /** How many files the record holds. */
  fileCount: number;
  status: string;
  lastUpdated: string;
}
