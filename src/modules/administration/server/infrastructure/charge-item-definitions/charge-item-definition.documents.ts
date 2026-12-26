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

/**
 * GraphQL documents for ChargeItemDefinition (FHIR R5) on the FHIR gateway.
 */
const LIST_FIELDS = `
  id
  meta { lastUpdated }
  title
  name
  status
  code { ${CODEABLE_CONCEPT} }
  instance { reference }
  propertyGroup {
    priceComponent {
      type
      amount { value currency }
    }
  }
`;

const FIELDS = `
  id
  meta { ${META} }
  url
  identifier { ${IDENTIFIER} }
  version
  name
  title
  status
  experimental
  publisher
  description
  purpose
  copyright
  code { ${CODEABLE_CONCEPT} }
  instance { ${REFERENCE} }
  applicability {
    condition { description expression language }
    effectivePeriod { ${PERIOD} }
  }
  propertyGroup {
    priceComponent {
      type
      code { ${CODEABLE_CONCEPT} }
      factor
      amount { value currency }
    }
  }
`;

const PriceComponentNodeSchema = z.object({
  type: z.string().nullish(),
  code: CodeableConceptNodeSchema.nullish(),
  factor: z.union([z.number(), z.string()]).nullish(),
  amount: z
    .object({
      value: z.union([z.number(), z.string()]).nullish(),
      currency: z.string().nullish(),
    })
    .nullish(),
});

export const ChargeItemDefinitionNodeSchema = z.object({
  id: z.string(),
  meta: MetaNodeSchema.nullish(),
  url: z.string().nullish(),
  identifier: z.array(IdentifierNodeSchema).nullish(),
  version: z.string().nullish(),
  name: z.string().nullish(),
  title: z.string().nullish(),
  status: z.string().nullish(),
  experimental: z.boolean().nullish(),
  publisher: z.string().nullish(),
  description: z.string().nullish(),
  purpose: z.string().nullish(),
  copyright: z.string().nullish(),
  code: CodeableConceptNodeSchema.nullish(),
  instance: z.array(ReferenceNodeSchema).nullish(),
  applicability: z
    .array(
      z.object({
        condition: z
          .object({
            description: z.string().nullish(),
            expression: z.string().nullish(),
            language: z.string().nullish(),
          })
          .nullish(),
        effectivePeriod: PeriodNodeSchema.nullish(),
      }),
    )
    .nullish(),
  propertyGroup: z
    .array(
      z.object({
        priceComponent: z.array(PriceComponentNodeSchema).nullish(),
      }),
    )
    .nullish(),
});
export type ChargeItemDefinitionNode = z.infer<typeof ChargeItemDefinitionNodeSchema>;

const SearchDataSchema = z.object({
  searchFhirChargeItemDefinitions: z.object({
    total: z.number().nullish(),
    chargeItemDefinitions: z.array(ChargeItemDefinitionNodeSchema),
  }),
});
const GetDataSchema = z.object({ getFhirChargeItemDefinition: ChargeItemDefinitionNodeSchema.nullable() });
const CreateDataSchema = z.object({ createFhirChargeItemDefinition: ChargeItemDefinitionNodeSchema });
const UpdateDataSchema = z.object({ updateFhirChargeItemDefinition: ChargeItemDefinitionNodeSchema });
const DeleteDataSchema = z.object({ deleteFhirChargeItemDefinition: z.boolean() });

export const searchChargeItemDefinitions = (variables: {
  params?: { name: string; value: string }[];
  count: number;
  offset: number;
  sort?: string;
}): GraphQLOperation<z.infer<typeof SearchDataSchema>> => ({
  name: "SearchChargeItemDefinitions",
  query: `query SearchChargeItemDefinitions($params: [FhirSearchParamInput!], $count: Int!, $offset: Int!, $sort: String) {
    searchFhirChargeItemDefinitions(params: $params, count: $count, offset: $offset, sort: $sort, total: ACCURATE) {
      total
      chargeItemDefinitions { ${LIST_FIELDS} }
    }
  }`,
  variables,
  schema: SearchDataSchema,
});

export const getChargeItemDefinition = (id: string): GraphQLOperation<z.infer<typeof GetDataSchema>> => ({
  name: "GetChargeItemDefinition",
  query: `query GetChargeItemDefinition($id: String!) { getFhirChargeItemDefinition(id: $id) { ${FIELDS} } }`,
  variables: { id },
  schema: GetDataSchema,
});

export const createChargeItemDefinition = (
  input: Record<string, unknown>,
): GraphQLOperation<z.infer<typeof CreateDataSchema>> => ({
  name: "CreateChargeItemDefinition",
  query: `mutation CreateChargeItemDefinition($input: FhirChargeItemDefinitionInput!) { createFhirChargeItemDefinition(input: $input) { ${FIELDS} } }`,
  variables: { input },
  schema: CreateDataSchema,
});

/** Merge-patch: an element sent as `null` is removed from the record, an element left out is kept. */
export const updateChargeItemDefinition = (
  id: string,
  input: Record<string, unknown>,
): GraphQLOperation<z.infer<typeof UpdateDataSchema>> => ({
  name: "UpdateChargeItemDefinition",
  query: `mutation UpdateChargeItemDefinition($id: String!, $input: FhirChargeItemDefinitionPatchInput!) { updateFhirChargeItemDefinition(id: $id, input: $input) { ${FIELDS} } }`,
  variables: { id, input },
  schema: UpdateDataSchema,
});

export const deleteChargeItemDefinition = (id: string): GraphQLOperation<z.infer<typeof DeleteDataSchema>> => ({
  name: "DeleteChargeItemDefinition",
  query: `mutation DeleteChargeItemDefinition($id: String!) { deleteFhirChargeItemDefinition(id: $id) }`,
  variables: { id },
  schema: DeleteDataSchema,
});
