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

/** One page, sorted by the FHIR server, with the patients the page names read in the same request. */
export const searchAppointments = (variables: { params: SearchParam[]; count: number; offset: number; sort?: string }): GraphQLOperation<z.infer<typeof SearchDataSchema>> => ({
  name: "SearchAppointments",
  query: `query SearchAppointments($params: [FhirSearchParamInput!], $count: Int!, $offset: Int!, $sort: String, $include: [String!]) {
    searchFhirAppointments(params: $params, count: $count, offset: $offset, sort: $sort, include: $include, total: ACCURATE) {
      total
      appointments { ${FIELDS} }
      included
    }
  }`,
  variables: { ...variables, include: ["Appointment:patient"] },
  schema: SearchDataSchema,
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
