import { z } from "zod";
import { CODEABLE_CONCEPT, IDENTIFIER, META } from "@/modules/shared/server/fhir/fragments";
import {
  CodeableConceptNodeSchema,
  IdentifierNodeSchema,
  MetaNodeSchema,
} from "@/modules/shared/server/fhir/nodes";
import type { GraphQLOperation } from "@/modules/shared/server/graphql";

/**
 * GraphQL documents for PlanDefinition on the FHIR gateway.
 */
const LIST_FIELDS = `
  id
  meta { lastUpdated }
  title
  name
  status
  type { ${CODEABLE_CONCEPT} }
  goal { description { text } }
  action { title }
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
  type { ${CODEABLE_CONCEPT} }
  status
  experimental
  publisher
  description
  usage
  purpose
  copyright
  topic { ${CODEABLE_CONCEPT} }
  goal {
    category { ${CODEABLE_CONCEPT} }
    description { ${CODEABLE_CONCEPT} }
    priority { ${CODEABLE_CONCEPT} }
  }
  action {
    title
    description
    code { ${CODEABLE_CONCEPT} }
    priority
    groupingBehavior
    selectionBehavior
    requiredBehavior
    precheckBehavior
    cardinalityBehavior
    definitionCanonical
  }
`;

export const PlanDefinitionNodeSchema = z.object({
  id: z.string(),
  meta: MetaNodeSchema.nullish(),
  url: z.string().nullish(),
  identifier: z.array(IdentifierNodeSchema).nullish(),
  version: z.string().nullish(),
  name: z.string().nullish(),
  title: z.string().nullish(),
  subtitle: z.string().nullish(),
  type: CodeableConceptNodeSchema.nullish(),
  status: z.string().nullish(),
  experimental: z.boolean().nullish(),
  publisher: z.string().nullish(),
  description: z.string().nullish(),
  usage: z.string().nullish(),
  purpose: z.string().nullish(),
  copyright: z.string().nullish(),
  topic: z.array(CodeableConceptNodeSchema).nullish(),
  goal: z
    .array(
      z.object({
        category: CodeableConceptNodeSchema.nullish(),
        description: CodeableConceptNodeSchema.nullish(),
        priority: CodeableConceptNodeSchema.nullish(),
      }),
    )
    .nullish(),
  action: z
    .array(
      z.object({
        title: z.string().nullish(),
        description: z.string().nullish(),
        code: z.array(CodeableConceptNodeSchema).nullish(),
        priority: z.string().nullish(),
        groupingBehavior: z.string().nullish(),
        selectionBehavior: z.string().nullish(),
        requiredBehavior: z.string().nullish(),
        precheckBehavior: z.string().nullish(),
        cardinalityBehavior: z.string().nullish(),
        definitionCanonical: z.string().nullish(),
      }),
    )
    .nullish(),
});
export type PlanDefinitionNode = z.infer<typeof PlanDefinitionNodeSchema>;

const SearchDataSchema = z.object({
  searchFhirPlanDefinitions: z.object({
    total: z.number().nullish(),
    planDefinitions: z.array(PlanDefinitionNodeSchema),
  }),
});
const GetDataSchema = z.object({ getFhirPlanDefinition: PlanDefinitionNodeSchema.nullable() });
const CreateDataSchema = z.object({ createFhirPlanDefinition: PlanDefinitionNodeSchema });
const UpdateDataSchema = z.object({ updateFhirPlanDefinition: PlanDefinitionNodeSchema });
const DeleteDataSchema = z.object({ deleteFhirPlanDefinition: z.boolean() });

export const searchPlanDefinitions = (variables: {
  params?: { name: string; value: string }[];
  count: number;
  offset: number;
  sort?: string;
}): GraphQLOperation<z.infer<typeof SearchDataSchema>> => ({
  name: "SearchPlanDefinitions",
  query: `query SearchPlanDefinitions($params: [FhirSearchParamInput!], $count: Int!, $offset: Int!, $sort: String) {
    searchFhirPlanDefinitions(params: $params, count: $count, offset: $offset, sort: $sort, total: ACCURATE) {
      total
      planDefinitions { ${LIST_FIELDS} }
    }
  }`,
  variables,
  schema: SearchDataSchema,
});

export const getPlanDefinition = (id: string): GraphQLOperation<z.infer<typeof GetDataSchema>> => ({
  name: "GetPlanDefinition",
  query: `query GetPlanDefinition($id: String!) { getFhirPlanDefinition(id: $id) { ${FIELDS} } }`,
  variables: { id },
  schema: GetDataSchema,
});

export const createPlanDefinition = (
  input: Record<string, unknown>,
): GraphQLOperation<z.infer<typeof CreateDataSchema>> => ({
  name: "CreatePlanDefinition",
  query: `mutation CreatePlanDefinition($input: FhirPlanDefinitionInput!) { createFhirPlanDefinition(input: $input) { ${FIELDS} } }`,
  variables: { input },
  schema: CreateDataSchema,
});

/** Merge-patch: an element sent as `null` is removed from the record, an element left out is kept. */
export const updatePlanDefinition = (
  id: string,
  input: Record<string, unknown>,
): GraphQLOperation<z.infer<typeof UpdateDataSchema>> => ({
  name: "UpdatePlanDefinition",
  query: `mutation UpdatePlanDefinition($id: String!, $input: FhirPlanDefinitionPatchInput!) { updateFhirPlanDefinition(id: $id, input: $input) { ${FIELDS} } }`,
  variables: { id, input },
  schema: UpdateDataSchema,
});

export const deletePlanDefinition = (id: string): GraphQLOperation<z.infer<typeof DeleteDataSchema>> => ({
  name: "DeletePlanDefinition",
  query: `mutation DeletePlanDefinition($id: String!) { deleteFhirPlanDefinition(id: $id) }`,
  variables: { id },
  schema: DeleteDataSchema,
});
