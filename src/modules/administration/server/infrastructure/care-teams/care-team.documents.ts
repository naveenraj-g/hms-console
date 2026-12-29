import { z } from "zod";
import { CODEABLE_CONCEPT, IDENTIFIER, META, PERIOD, REFERENCE } from "@/modules/shared/server/fhir/fragments";
import {
  CodeableConceptNodeSchema,
  IdentifierNodeSchema,
  MetaNodeSchema,
  PeriodNodeSchema,
  ReferenceNodeSchema,
} from "@/modules/shared/server/fhir/nodes";
import type { GraphQLOperation } from "@/modules/shared/server/graphql";

/** GraphQL documents for CareTeam on the FHIR gateway (FHIR R4 element names). */
const PARTICIPANT = `role { ${CODEABLE_CONCEPT} } member { ${REFERENCE} } onBehalfOf { ${REFERENCE} } period { ${PERIOD} }`;

const LIST_FIELDS = `
  id
  meta { lastUpdated }
  status
  name
  category { ${CODEABLE_CONCEPT} }
  subject { ${REFERENCE} }
  participant { ${PARTICIPANT} }
`;

const FIELDS = `
  id
  meta { ${META} }
  identifier { ${IDENTIFIER} }
  status
  category { ${CODEABLE_CONCEPT} }
  name
  subject { ${REFERENCE} }
  period { ${PERIOD} }
  participant { ${PARTICIPANT} }
  reasonCode { ${CODEABLE_CONCEPT} }
  managingOrganization { ${REFERENCE} }
`;

export const CareTeamNodeSchema = z.object({
  id: z.string(),
  meta: MetaNodeSchema.nullish(),
  identifier: z.array(IdentifierNodeSchema).nullish(),
  status: z.string().nullish(),
  category: z.array(CodeableConceptNodeSchema).nullish(),
  name: z.string().nullish(),
  subject: ReferenceNodeSchema.nullish(),
  period: PeriodNodeSchema.nullish(),
  participant: z
    .array(
      z.object({
        role: z.array(CodeableConceptNodeSchema).nullish(),
        member: ReferenceNodeSchema.nullish(),
        onBehalfOf: ReferenceNodeSchema.nullish(),
        period: PeriodNodeSchema.nullish(),
      }),
    )
    .nullish(),
  reasonCode: z.array(CodeableConceptNodeSchema).nullish(),
  managingOrganization: z.array(ReferenceNodeSchema).nullish(),
});
export type CareTeamNode = z.infer<typeof CareTeamNodeSchema>;

const SearchDataSchema = z.object({
  searchFhirCareTeams: z.object({ total: z.number().nullish(), careTeams: z.array(CareTeamNodeSchema) }),
});
const GetDataSchema = z.object({ getFhirCareTeam: CareTeamNodeSchema.nullable() });
const CreateDataSchema = z.object({ createFhirCareTeam: CareTeamNodeSchema });
const UpdateDataSchema = z.object({ updateFhirCareTeam: CareTeamNodeSchema });
const DeleteDataSchema = z.object({ deleteFhirCareTeam: z.boolean() });

export const searchCareTeams = (variables: {
  params?: { name: string; value: string }[];
  count: number;
  offset: number;
  sort?: string;
}): GraphQLOperation<z.infer<typeof SearchDataSchema>> => ({
  name: "SearchCareTeams",
  query: `query SearchCareTeams($params: [FhirSearchParamInput!], $count: Int!, $offset: Int!, $sort: String) {
    searchFhirCareTeams(params: $params, count: $count, offset: $offset, sort: $sort, total: ACCURATE) {
      total
      careTeams { ${LIST_FIELDS} }
    }
  }`,
  variables,
  schema: SearchDataSchema,
});

export const getCareTeam = (id: string): GraphQLOperation<z.infer<typeof GetDataSchema>> => ({
  name: "GetCareTeam",
  query: `query GetCareTeam($id: String!) { getFhirCareTeam(id: $id) { ${FIELDS} } }`,
  variables: { id },
  schema: GetDataSchema,
});

export const createCareTeam = (
  input: Record<string, unknown>,
): GraphQLOperation<z.infer<typeof CreateDataSchema>> => ({
  name: "CreateCareTeam",
  query: `mutation CreateCareTeam($input: FhirCareTeamInput!) { createFhirCareTeam(input: $input) { ${FIELDS} } }`,
  variables: { input },
  schema: CreateDataSchema,
});

/** Merge-patch: an element sent as `null` is removed from the record, an element left out is kept. */
export const updateCareTeam = (
  id: string,
  input: Record<string, unknown>,
): GraphQLOperation<z.infer<typeof UpdateDataSchema>> => ({
  name: "UpdateCareTeam",
  query: `mutation UpdateCareTeam($id: String!, $input: FhirCareTeamPatchInput!) { updateFhirCareTeam(id: $id, input: $input) { ${FIELDS} } }`,
  variables: { id, input },
  schema: UpdateDataSchema,
});

export const deleteCareTeam = (id: string): GraphQLOperation<z.infer<typeof DeleteDataSchema>> => ({
  name: "DeleteCareTeam",
  query: `mutation DeleteCareTeam($id: String!) { deleteFhirCareTeam(id: $id) }`,
  variables: { id },
  schema: DeleteDataSchema,
});
