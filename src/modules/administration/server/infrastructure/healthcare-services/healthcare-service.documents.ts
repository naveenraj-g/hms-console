import { z } from "zod";
import { CODEABLE_CONCEPT, CONTACT_POINT, IDENTIFIER, REFERENCE } from "@/modules/shared/server/fhir/fragments";
import {
  CodeableConceptNodeSchema,
  ContactPointNodeSchema,
  IdentifierNodeSchema,
  PeriodNodeSchema,
  ReferenceNodeSchema,
} from "@/modules/shared/server/fhir/nodes";
import type { GraphQLOperation } from "@/modules/shared/server/graphql";

/**
 * GraphQL documents for HealthcareService on the FHIR gateway (FHIR R4 element names) and the shape of what
 * comes back. GraphQL returns `null` for a missing value, hence `nullish`. The table needs a few elements;
 * one record needs all.
 */
const LIST_FIELDS = `
  id
  meta { lastUpdated }
  active
  name
  appointmentRequired
  providedBy { ${REFERENCE} }
  category { ${CODEABLE_CONCEPT} }
  specialty { ${CODEABLE_CONCEPT} }
`;

const FIELDS = `
  id
  meta { lastUpdated }
  active
  name
  comment
  extraDetails
  appointmentRequired
  providedBy { ${REFERENCE} }
  category { ${CODEABLE_CONCEPT} }
  type { ${CODEABLE_CONCEPT} }
  specialty { ${CODEABLE_CONCEPT} }
  program { ${CODEABLE_CONCEPT} }
  characteristic { ${CODEABLE_CONCEPT} }
  communication { ${CODEABLE_CONCEPT} }
  referralMethod { ${CODEABLE_CONCEPT} }
  serviceProvisionCode { ${CODEABLE_CONCEPT} }
  eligibility { code { ${CODEABLE_CONCEPT} } comment }
  location { ${REFERENCE} }
  coverageArea { ${REFERENCE} }
  identifier { ${IDENTIFIER} }
  telecom { ${CONTACT_POINT} }
  availableTime { daysOfWeek allDay availableStartTime availableEndTime }
  notAvailable { description during { start end } }
  availabilityExceptions
  endpoint { ${REFERENCE} }
`;

const concepts = z.array(CodeableConceptNodeSchema).nullish();

export const HealthcareServiceNodeSchema = z.object({
  id: z.string(),
  meta: z.object({ lastUpdated: z.string().nullish() }).nullish(),
  active: z.boolean().nullish(),
  name: z.string().nullish(),
  comment: z.string().nullish(),
  extraDetails: z.string().nullish(),
  appointmentRequired: z.boolean().nullish(),
  providedBy: ReferenceNodeSchema.nullish(),
  category: concepts,
  type: concepts,
  specialty: concepts,
  program: concepts,
  characteristic: concepts,
  communication: concepts,
  referralMethod: concepts,
  serviceProvisionCode: concepts,
  eligibility: z.array(z.object({ code: CodeableConceptNodeSchema.nullish(), comment: z.string().nullish() })).nullish(),
  location: z.array(ReferenceNodeSchema).nullish(),
  coverageArea: z.array(ReferenceNodeSchema).nullish(),
  identifier: z.array(IdentifierNodeSchema).nullish(),
  telecom: z.array(ContactPointNodeSchema).nullish(),
  availableTime: z
    .array(
      z.object({
        daysOfWeek: z.array(z.string()).nullish(),
        allDay: z.boolean().nullish(),
        availableStartTime: z.string().nullish(),
        availableEndTime: z.string().nullish(),
      }),
    )
    .nullish(),
  notAvailable: z.array(z.object({ description: z.string().nullish(), during: PeriodNodeSchema.nullish() })).nullish(),
  availabilityExceptions: z.string().nullish(),
  endpoint: z.array(ReferenceNodeSchema).nullish(),
});
export type HealthcareServiceNode = z.infer<typeof HealthcareServiceNodeSchema>;

const SearchDataSchema = z.object({
  searchFhirHealthcareServices: z.object({ total: z.number().nullish(), healthcareServices: z.array(HealthcareServiceNodeSchema) }),
});
const GetDataSchema = z.object({ getFhirHealthcareService: HealthcareServiceNodeSchema.nullable() });
const CreateDataSchema = z.object({ createFhirHealthcareService: HealthcareServiceNodeSchema });
const UpdateDataSchema = z.object({ updateFhirHealthcareService: HealthcareServiceNodeSchema });
const DeleteDataSchema = z.object({ deleteFhirHealthcareService: z.boolean() });

/** FHIR search: `name:contains` and `active` (through `params`), `_sort`, paging. */
export const searchHealthcareServices = (variables: {
  params?: { name: string; value: string }[];
  count: number;
  offset: number;
  sort?: string;
}): GraphQLOperation<z.infer<typeof SearchDataSchema>> => ({
  name: "SearchHealthcareServices",
  query: `query SearchHealthcareServices($params: [FhirSearchParamInput!], $count: Int!, $offset: Int!, $sort: String) {
    searchFhirHealthcareServices(params: $params, count: $count, offset: $offset, sort: $sort, total: ACCURATE) {
      total
      healthcareServices { ${LIST_FIELDS} }
    }
  }`,
  variables,
  schema: SearchDataSchema,
});

export const getHealthcareService = (id: string): GraphQLOperation<z.infer<typeof GetDataSchema>> => ({
  name: "GetHealthcareService",
  query: `query GetHealthcareService($id: String!) { getFhirHealthcareService(id: $id) { ${FIELDS} } }`,
  variables: { id },
  schema: GetDataSchema,
});

export const createHealthcareService = (input: Record<string, unknown>): GraphQLOperation<z.infer<typeof CreateDataSchema>> => ({
  name: "CreateHealthcareService",
  query: `mutation CreateHealthcareService($input: FhirHealthcareServiceInput!) { createFhirHealthcareService(input: $input) { ${FIELDS} } }`,
  variables: { input },
  schema: CreateDataSchema,
});

/** Merge-patch: an element sent as `null` is removed from the record, an element left out is kept. */
export const updateHealthcareService = (id: string, input: Record<string, unknown>): GraphQLOperation<z.infer<typeof UpdateDataSchema>> => ({
  name: "UpdateHealthcareService",
  query: `mutation UpdateHealthcareService($id: String!, $input: FhirHealthcareServicePatchInput!) { updateFhirHealthcareService(id: $id, input: $input) { ${FIELDS} } }`,
  variables: { id, input },
  schema: UpdateDataSchema,
});

export const deleteHealthcareService = (id: string): GraphQLOperation<z.infer<typeof DeleteDataSchema>> => ({
  name: "DeleteHealthcareService",
  query: `mutation DeleteHealthcareService($id: String!) { deleteFhirHealthcareService(id: $id) }`,
  variables: { id },
  schema: DeleteDataSchema,
});
