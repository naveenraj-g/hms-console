import { z } from "zod";
import { CODEABLE_CONCEPT, REFERENCE } from "@/modules/shared/server/fhir/fragments";
import { CodeableConceptNodeSchema, ReferenceNodeSchema } from "@/modules/shared/server/fhir/nodes";
import type { SearchParam } from "@/modules/shared/server/fhir/resource-service";
import type { GraphQLOperation } from "@/modules/shared/server/graphql";

const concepts = z.array(CodeableConceptNodeSchema).nullish();

export const AppointmentNodeSchema = z.object({
  id: z.string(),
  status: z.string(),
  serviceCategory: concepts,
  specialty: concepts,
  appointmentType: CodeableConceptNodeSchema.nullish(),
  reasonCode: concepts,
  cancelationReason: CodeableConceptNodeSchema.nullish(),
  start: z.string().nullish(),
  end: z.string().nullish(),
  minutesDuration: z.number().nullish(),
  created: z.string().nullish(),
  basedOn: z.array(ReferenceNodeSchema).nullish(),
  participant: z.array(z.object({ actor: ReferenceNodeSchema.nullish() })).nullish(),
});
export type AppointmentNode = z.infer<typeof AppointmentNodeSchema>;

const FIELDS = `
  id status
  serviceCategory { ${CODEABLE_CONCEPT} }
  specialty { ${CODEABLE_CONCEPT} }
  appointmentType { ${CODEABLE_CONCEPT} }
  reasonCode { ${CODEABLE_CONCEPT} }
  cancelationReason { ${CODEABLE_CONCEPT} }
  start end minutesDuration created
  basedOn { ${REFERENCE} }
  participant { actor { ${REFERENCE} } }
`;

const SearchDataSchema = z.object({
  searchFhirAppointments: z.object({
    total: z.number().nullish(),
    appointments: z.array(AppointmentNodeSchema),
    /** The patients the appointments name, as raw FHIR JSON: the appointment itself holds only a link to each. */
    included: z.array(z.record(z.string(), z.unknown())).nullish(),
  }),
});
const CreateDataSchema = z.object({ createFhirAppointment: AppointmentNodeSchema });
const UpdateDataSchema = z.object({ updateFhirAppointment: AppointmentNodeSchema });

/**
 * One page, sorted by the FHIR server, with the patients the page names read in the same request, and (unless
 * `referrals` is false) the referrals the appointments are based on, whose requester is shown as "Referred by".
 */
export const searchAppointments = (
  variables: { params: SearchParam[]; count: number; offset: number; sort?: string },
  referrals = true,
): GraphQLOperation<z.infer<typeof SearchDataSchema>> => ({
  name: "SearchAppointments",
  query: `query SearchAppointments($params: [FhirSearchParamInput!], $count: Int!, $offset: Int!, $sort: String, $include: [String!]) {
    searchFhirAppointments(params: $params, count: $count, offset: $offset, sort: $sort, include: $include, total: ACCURATE) {
      total
      appointments { ${FIELDS} }
      included
    }
  }`,
  variables: { ...variables, include: referrals ? ["Appointment:patient", "Appointment:based-on"] : ["Appointment:patient"] },
  schema: SearchDataSchema,
});

/** One appointment by id, with its patient and its referral (full FHIR JSON under `included`). */
export const viewAppointment = (id: string): GraphQLOperation<z.infer<typeof SearchDataSchema>> => ({
  name: "ViewAppointment",
  query: `query ViewAppointment($params: [FhirSearchParamInput!], $include: [String!]) {
    searchFhirAppointments(params: $params, count: 1, offset: 0, include: $include) {
      total
      appointments { ${FIELDS} }
      included
    }
  }`,
  variables: { params: [{ name: "_id", value: id }], include: ["Appointment:patient", "Appointment:based-on"] } as never,
  schema: SearchDataSchema,
});

const DocumentsDataSchema = z.object({
  searchFhirDocumentReferences: z.object({ documentReferences: z.array(z.record(z.string(), z.unknown())) }),
});

/** The documents (referral letters) by id, as FHIR JSON. */
export const documentsById = (ids: string[]): GraphQLOperation<z.infer<typeof DocumentsDataSchema>> => ({
  name: "ReferralDocuments",
  query: `query ReferralDocuments($params: [FhirSearchParamInput!], $count: Int!) {
    searchFhirDocumentReferences(params: $params, count: $count, offset: 0) {
      documentReferences { id status type { ${CODEABLE_CONCEPT} } subject { ${REFERENCE} } date description content { attachment { contentType url title size creation } } }
    }
  }`,
  variables: { params: [{ name: "_id", value: ids.join(",") }], count: ids.length } as never,
  schema: DocumentsDataSchema,
});

export const createAppointment = (input: Record<string, unknown>): GraphQLOperation<z.infer<typeof CreateDataSchema>> => ({
  name: "CreateAppointment",
  query: `mutation CreateAppointment($input: FhirAppointmentInput!) { createFhirAppointment(input: $input) { ${FIELDS} } }`,
  variables: { input },
  schema: CreateDataSchema,
});

/** Merge-patch: an element sent as `null` is removed from the record, an element left out is kept. */
export const updateAppointment = (id: string, input: Record<string, unknown>): GraphQLOperation<z.infer<typeof UpdateDataSchema>> => ({
  name: "UpdateAppointment",
  query: `mutation UpdateAppointment($id: String!, $input: FhirAppointmentPatchInput!) { updateFhirAppointment(id: $id, input: $input) { ${FIELDS} } }`,
  variables: { id, input },
  schema: UpdateDataSchema,
});
