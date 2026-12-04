import { z } from "zod";
import {
  CodeableConceptSchema,
  CodingSchema,
  ContactPointSchema,
  IdentifierSchema,
  PeriodSchema,
  ReferenceSchema,
  emptyCodeableConcept,
  emptyPeriod,
  emptyReference,
} from "@/modules/shared/entities/fhir";
import type { TableQueryConfig } from "@/modules/shared/entities/table/search-params";

/**
 * An Endpoint (an address a system can be reached at: a FHIR server, an HL7 interface, a DICOM node) as the
 * application sees it: the form model below plus the server's id and last-change time.
 */
export type Endpoint = TEndpointForm & {
  id: string;
  /** ISO timestamp of the last change on the FHIR server. */
  lastUpdated?: string;
};

/** Endpoint statuses (FHIR `endpoint-status`, a required binding). */
export const ENDPOINT_STATUSES = ["active", "suspended", "error", "off", "entered-in-error", "test"] as const;

/** The URL query of the endpoints table: which columns sort or filter, and the page sizes. */
export const endpointsQueryConfig = {
  pageSizes: [10, 20, 50],
  sortableColumns: ["name", "lastUpdated"],
  filterableColumns: ["status"],
  defaultSort: [{ id: "name", desc: false }],
  maxSearchLength: 80,
} as const satisfies TableQueryConfig;

const ValueSchema = z.object({ value: z.string().trim().min(1).max(300) });

/**
 * The create and edit form, shared by the browser form and the server action. It covers the whole FHIR R4
 * Endpoint. FHIR requires a status, a connection type, at least one payload type and an address.
 */
export const EndpointFormSchema = z.object({
  name: z.string().trim().max(120),
  status: z.enum(ENDPOINT_STATUSES),
  /** How to connect (a single coding, e.g. "hl7-fhir-rest"). */
  connectionType: CodingSchema.refine((coding) => coding.code.length > 0, { path: ["code"], message: "validation.required" }),
  /** What the endpoint exchanges (at least one). */
  payloadTypes: z.array(CodeableConceptSchema).min(1, "validation.required").max(20),
  /** Content types, e.g. "application/fhir+json". */
  payloadMimeTypes: z.array(ValueSchema).max(20),
  /** The technical address: a URL, or for some connection types a host name or id. */
  address: z.string().trim().min(1, "validation.required").max(500),
  /** Extra HTTP headers to send, as "Name: value". */
  headers: z.array(ValueSchema).max(20),
  managingOrganization: ReferenceSchema,
  contacts: z.array(ContactPointSchema).max(20),
  identifiers: z.array(IdentifierSchema).max(20),
  period: PeriodSchema,
});
export type TEndpointForm = z.infer<typeof EndpointFormSchema>;

export const EndpointUpdateSchema = EndpointFormSchema.extend({ id: z.string().regex(/^[A-Za-z0-9\-.]{1,64}$/) });
export type TEndpointUpdate = z.infer<typeof EndpointUpdateSchema>;

/** A new endpoint: active, nothing else filled in. A function so each form gets fresh arrays. */
export const emptyEndpointForm = (): TEndpointForm => ({
  name: "",
  status: "active",
  connectionType: { system: "", code: "", display: "" },
  payloadTypes: [emptyCodeableConcept()],
  payloadMimeTypes: [],
  address: "",
  headers: [],
  managingOrganization: emptyReference(),
  contacts: [],
  identifiers: [],
  period: emptyPeriod(),
});

/** What the table shows per row (plain strings, ready to render). */
export interface EndpointRow {
  id: string;
  name: string;
  address: string;
  /** How to connect, e.g. "HL7 FHIR". */
  connectionType: string;
  managingOrganization: string;
  status: string;
  lastUpdated: string;
}
