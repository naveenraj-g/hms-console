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
 * GraphQL documents for ObservationDefinition on the FHIR gateway (FHIR R4 element names).
 */
const SIMPLE_QUANTITY = "value unit system code";
const QUANTITY_RANGE = `low { ${SIMPLE_QUANTITY} } high { ${SIMPLE_QUANTITY} }`;

const LIST_FIELDS = `
  id
  meta { lastUpdated }
  code { ${CODEABLE_CONCEPT} }
  category { ${CODEABLE_CONCEPT} }
  preferredReportName
  permittedDataType
  quantitativeDetails { unit { ${CODEABLE_CONCEPT} } decimalPrecision }
  qualifiedInterval { category }
`;

const FIELDS = `
  id
  meta { ${META} }
  code { ${CODEABLE_CONCEPT} }
  category { ${CODEABLE_CONCEPT} }
  identifier { ${IDENTIFIER} }
  preferredReportName
  permittedDataType
  multipleResultsAllowed
  method { ${CODEABLE_CONCEPT} }
  quantitativeDetails {
    customaryUnit { ${CODEABLE_CONCEPT} }
    unit { ${CODEABLE_CONCEPT} }
    conversionFactor
    decimalPrecision
  }
  qualifiedInterval {
    category
    range { ${QUANTITY_RANGE} }
    context { ${CODEABLE_CONCEPT} }
    appliesTo { ${CODEABLE_CONCEPT} }
    gender
    age { ${QUANTITY_RANGE} }
    gestationalAge { ${QUANTITY_RANGE} }
    condition
  }
  validCodedValueSet { ${REFERENCE} }
  normalCodedValueSet { ${REFERENCE} }
  abnormalCodedValueSet { ${REFERENCE} }
  criticalCodedValueSet { ${REFERENCE} }
`;

const SimpleQuantityNodeSchema = z.object({
  value: z.union([z.number(), z.string()]).nullish(),
  unit: z.string().nullish(),
  system: z.string().nullish(),
  code: z.string().nullish(),
});

const QuantityRangeNodeSchema = z.object({
  low: SimpleQuantityNodeSchema.nullish(),
  high: SimpleQuantityNodeSchema.nullish(),
});

export const ObservationDefinitionNodeSchema = z.object({
  id: z.string(),
  meta: MetaNodeSchema.nullish(),
  code: CodeableConceptNodeSchema.nullish(),
  category: z.array(CodeableConceptNodeSchema).nullish(),
  identifier: z.array(IdentifierNodeSchema).nullish(),
  preferredReportName: z.string().nullish(),
  permittedDataType: z.array(z.string()).nullish(),
  multipleResultsAllowed: z.boolean().nullish(),
  method: CodeableConceptNodeSchema.nullish(),
  quantitativeDetails: z
    .object({
      customaryUnit: CodeableConceptNodeSchema.nullish(),
      unit: CodeableConceptNodeSchema.nullish(),
      conversionFactor: z.union([z.number(), z.string()]).nullish(),
      decimalPrecision: z.number().nullish(),
    })
    .nullish(),
  qualifiedInterval: z
    .array(
      z.object({
        category: z.string().nullish(),
        range: QuantityRangeNodeSchema.nullish(),
        context: CodeableConceptNodeSchema.nullish(),
        appliesTo: z.array(CodeableConceptNodeSchema).nullish(),
        gender: z.string().nullish(),
        age: QuantityRangeNodeSchema.nullish(),
        gestationalAge: QuantityRangeNodeSchema.nullish(),
        condition: z.string().nullish(),
      }),
    )
    .nullish(),
  validCodedValueSet: ReferenceNodeSchema.nullish(),
  normalCodedValueSet: ReferenceNodeSchema.nullish(),
  abnormalCodedValueSet: ReferenceNodeSchema.nullish(),
  criticalCodedValueSet: ReferenceNodeSchema.nullish(),
});
export type ObservationDefinitionNode = z.infer<typeof ObservationDefinitionNodeSchema>;

const SearchDataSchema = z.object({
  searchFhirObservationDefinitions: z.object({
    total: z.number().nullish(),
    observationDefinitions: z.array(ObservationDefinitionNodeSchema),
  }),
});
const GetDataSchema = z.object({ getFhirObservationDefinition: ObservationDefinitionNodeSchema.nullable() });
const CreateDataSchema = z.object({ createFhirObservationDefinition: ObservationDefinitionNodeSchema });
const UpdateDataSchema = z.object({ updateFhirObservationDefinition: ObservationDefinitionNodeSchema });
const DeleteDataSchema = z.object({ deleteFhirObservationDefinition: z.boolean() });

export const searchObservationDefinitions = (variables: {
  count: number;
  offset: number;
  sort?: string;
}): GraphQLOperation<z.infer<typeof SearchDataSchema>> => ({
  name: "SearchObservationDefinitions",
  query: `query SearchObservationDefinitions($count: Int!, $offset: Int!, $sort: String) {
    searchFhirObservationDefinitions(count: $count, offset: $offset, sort: $sort, total: ACCURATE) {
      total
      observationDefinitions { ${LIST_FIELDS} }
    }
  }`,
  variables,
  schema: SearchDataSchema,
});

export const getObservationDefinition = (id: string): GraphQLOperation<z.infer<typeof GetDataSchema>> => ({
  name: "GetObservationDefinition",
  query: `query GetObservationDefinition($id: String!) { getFhirObservationDefinition(id: $id) { ${FIELDS} } }`,
  variables: { id },
  schema: GetDataSchema,
});

export const createObservationDefinition = (
  input: Record<string, unknown>,
): GraphQLOperation<z.infer<typeof CreateDataSchema>> => ({
  name: "CreateObservationDefinition",
  query: `mutation CreateObservationDefinition($input: FhirObservationDefinitionInput!) { createFhirObservationDefinition(input: $input) { ${FIELDS} } }`,
  variables: { input },
  schema: CreateDataSchema,
});

/** Merge-patch: an element sent as `null` is removed from the record, an element left out is kept. */
export const updateObservationDefinition = (
  id: string,
  input: Record<string, unknown>,
): GraphQLOperation<z.infer<typeof UpdateDataSchema>> => ({
  name: "UpdateObservationDefinition",
  query: `mutation UpdateObservationDefinition($id: String!, $input: FhirObservationDefinitionPatchInput!) { updateFhirObservationDefinition(id: $id, input: $input) { ${FIELDS} } }`,
  variables: { id, input },
  schema: UpdateDataSchema,
});

export const deleteObservationDefinition = (id: string): GraphQLOperation<z.infer<typeof DeleteDataSchema>> => ({
  name: "DeleteObservationDefinition",
  query: `mutation DeleteObservationDefinition($id: String!) { deleteFhirObservationDefinition(id: $id) }`,
  variables: { id },
  schema: DeleteDataSchema,
});

const ActivityDefinitionsDataSchema = z.object({
  searchFhirActivityDefinitions: z.object({
    total: z.number().nullish(),
    activityDefinitions: z.array(
      z.object({
        id: z.string(),
        name: z.string().nullish(),
        title: z.string().nullish(),
        observationResultRequirement: z.array(z.object({ reference: z.string().nullish() })).nullish(),
      }),
    ),
  }),
});

/**
 * The tests (ActivityDefinitions) and the result definitions each one asks for. R4 has no search parameter for
 * `observationResultRequirement`, so the tests are read and the ones that name the record are picked in code.
 */
export const searchActivityDefinitionRequirements = (variables: {
  count: number;
  offset: number;
}): GraphQLOperation<z.infer<typeof ActivityDefinitionsDataSchema>> => ({
  name: "SearchActivityDefinitionRequirements",
  query: `query SearchActivityDefinitionRequirements($count: Int!, $offset: Int!) {
    searchFhirActivityDefinitions(count: $count, offset: $offset, total: ACCURATE) {
      total
      activityDefinitions { id name title observationResultRequirement { reference } }
    }
  }`,
  variables,
  schema: ActivityDefinitionsDataSchema,
});
