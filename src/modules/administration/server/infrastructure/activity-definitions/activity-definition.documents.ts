import { z } from "zod";
import { CODEABLE_CONCEPT, IDENTIFIER, META, REFERENCE } from "@/modules/shared/server/fhir/fragments";
import {
  CodeableConceptNodeSchema,
  IdentifierNodeSchema,
  MetaNodeSchema,
  ReferenceNodeSchema,
} from "@/modules/shared/server/fhir/nodes";
import type { GraphQLOperation } from "@/modules/shared/server/graphql";

/**
 * GraphQL documents for ActivityDefinition on the FHIR gateway (FHIR R4 element names).
 */
const LIST_FIELDS = `
  id
  meta { lastUpdated }
  title
  name
  url
  status
  kind
  code { ${CODEABLE_CONCEPT} }
  specimenRequirement { reference }
  observationResultRequirement { reference }
`;

const FIELDS = `
  id
  meta { ${META} }
  url
  identifier { ${IDENTIFIER} }
  version
  name
  title
  subtitle
  status
  experimental
  publisher
  description
  purpose
  usage
  copyright
  topic { ${CODEABLE_CONCEPT} }
  kind
  code { ${CODEABLE_CONCEPT} }
  intent
  priority
  doNotPerform
  location { ${REFERENCE} }
  bodySite { ${CODEABLE_CONCEPT} }
  specimenRequirement { ${REFERENCE} }
  observationResultRequirement { ${REFERENCE} }
`;

export const ActivityDefinitionNodeSchema = z.object({
  id: z.string(),
  meta: MetaNodeSchema.nullish(),
  url: z.string().nullish(),
  identifier: z.array(IdentifierNodeSchema).nullish(),
  version: z.string().nullish(),
  name: z.string().nullish(),
  title: z.string().nullish(),
  subtitle: z.string().nullish(),
  status: z.string().nullish(),
  experimental: z.boolean().nullish(),
  publisher: z.string().nullish(),
  description: z.string().nullish(),
  purpose: z.string().nullish(),
  usage: z.string().nullish(),
  copyright: z.string().nullish(),
  topic: z.array(CodeableConceptNodeSchema).nullish(),
  kind: z.string().nullish(),
  code: CodeableConceptNodeSchema.nullish(),
  intent: z.string().nullish(),
  priority: z.string().nullish(),
  doNotPerform: z.boolean().nullish(),
  location: ReferenceNodeSchema.nullish(),
  bodySite: z.array(CodeableConceptNodeSchema).nullish(),
  specimenRequirement: z.array(ReferenceNodeSchema).nullish(),
  observationResultRequirement: z.array(ReferenceNodeSchema).nullish(),
});
export type ActivityDefinitionNode = z.infer<typeof ActivityDefinitionNodeSchema>;

const SearchDataSchema = z.object({
  searchFhirActivityDefinitions: z.object({
    total: z.number().nullish(),
    activityDefinitions: z.array(ActivityDefinitionNodeSchema),
  }),
});
const GetDataSchema = z.object({ getFhirActivityDefinition: ActivityDefinitionNodeSchema.nullable() });
const CreateDataSchema = z.object({ createFhirActivityDefinition: ActivityDefinitionNodeSchema });
const UpdateDataSchema = z.object({ updateFhirActivityDefinition: ActivityDefinitionNodeSchema });
const DeleteDataSchema = z.object({ deleteFhirActivityDefinition: z.boolean() });

export const searchActivityDefinitions = (variables: {
  params?: { name: string; value: string }[];
  count: number;
  offset: number;
  sort?: string;
}): GraphQLOperation<z.infer<typeof SearchDataSchema>> => ({
  name: "SearchActivityDefinitions",
  query: `query SearchActivityDefinitions($params: [FhirSearchParamInput!], $count: Int!, $offset: Int!, $sort: String) {
    searchFhirActivityDefinitions(params: $params, count: $count, offset: $offset, sort: $sort, total: ACCURATE) {
      total
      activityDefinitions { ${LIST_FIELDS} }
    }
  }`,
  variables,
  schema: SearchDataSchema,
});

export const getActivityDefinition = (id: string): GraphQLOperation<z.infer<typeof GetDataSchema>> => ({
  name: "GetActivityDefinition",
  query: `query GetActivityDefinition($id: String!) { getFhirActivityDefinition(id: $id) { ${FIELDS} } }`,
  variables: { id },
  schema: GetDataSchema,
});

export const createActivityDefinition = (
  input: Record<string, unknown>,
): GraphQLOperation<z.infer<typeof CreateDataSchema>> => ({
  name: "CreateActivityDefinition",
  query: `mutation CreateActivityDefinition($input: FhirActivityDefinitionInput!) { createFhirActivityDefinition(input: $input) { ${FIELDS} } }`,
  variables: { input },
  schema: CreateDataSchema,
});

/** Merge-patch: an element sent as `null` is removed from the record, an element left out is kept. */
export const updateActivityDefinition = (
  id: string,
  input: Record<string, unknown>,
): GraphQLOperation<z.infer<typeof UpdateDataSchema>> => ({
  name: "UpdateActivityDefinition",
  query: `mutation UpdateActivityDefinition($id: String!, $input: FhirActivityDefinitionPatchInput!) { updateFhirActivityDefinition(id: $id, input: $input) { ${FIELDS} } }`,
  variables: { id, input },
  schema: UpdateDataSchema,
});

export const deleteActivityDefinition = (id: string): GraphQLOperation<z.infer<typeof DeleteDataSchema>> => ({
  name: "DeleteActivityDefinition",
  query: `mutation DeleteActivityDefinition($id: String!) { deleteFhirActivityDefinition(id: $id) }`,
  variables: { id },
  schema: DeleteDataSchema,
});
