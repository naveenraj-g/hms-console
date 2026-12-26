import { z } from "zod";
import { CODEABLE_CONCEPT, IDENTIFIER, META } from "@/modules/shared/server/fhir/fragments";
import {
  CodeableConceptNodeSchema,
  IdentifierNodeSchema,
  MetaNodeSchema,
} from "@/modules/shared/server/fhir/nodes";
import type { GraphQLOperation } from "@/modules/shared/server/graphql";

/**
 * GraphQL documents for SpecimenDefinition on the FHIR gateway (FHIR R4 element names).
 */
const SIMPLE_QUANTITY = "value unit system code";
const QUANTITY_RANGE = `low { ${SIMPLE_QUANTITY} } high { ${SIMPLE_QUANTITY} }`;

const LIST_FIELDS = `
  id
  meta { lastUpdated }
  identifier { ${IDENTIFIER} }
  typeCollected { ${CODEABLE_CONCEPT} }
  timeAspect
  collection { ${CODEABLE_CONCEPT} }
  typeTested {
    preference
    container { type { ${CODEABLE_CONCEPT} } }
  }
`;

const FIELDS = `
  id
  meta { ${META} }
  identifier { ${IDENTIFIER} }
  typeCollected { ${CODEABLE_CONCEPT} }
  patientPreparation { ${CODEABLE_CONCEPT} }
  timeAspect
  collection { ${CODEABLE_CONCEPT} }
  typeTested {
    isDerived
    type { ${CODEABLE_CONCEPT} }
    preference
    container {
      material { ${CODEABLE_CONCEPT} }
      type { ${CODEABLE_CONCEPT} }
      cap { ${CODEABLE_CONCEPT} }
      description
      capacity { ${SIMPLE_QUANTITY} }
      minimumVolumeQuantity { ${SIMPLE_QUANTITY} }
      minimumVolumeString
      additive { additiveCodeableConcept { ${CODEABLE_CONCEPT} } }
      preparation
    }
    requirement
    retentionTime { ${SIMPLE_QUANTITY} }
    rejectionCriterion { ${CODEABLE_CONCEPT} }
    handling {
      temperatureQualifier { ${CODEABLE_CONCEPT} }
      temperatureRange { ${QUANTITY_RANGE} }
      maxDuration { ${SIMPLE_QUANTITY} }
      instruction
    }
  }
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

export const SpecimenDefinitionNodeSchema = z.object({
  id: z.string(),
  meta: MetaNodeSchema.nullish(),
  identifier: IdentifierNodeSchema.nullish(),
  typeCollected: CodeableConceptNodeSchema.nullish(),
  patientPreparation: z.array(CodeableConceptNodeSchema).nullish(),
  timeAspect: z.string().nullish(),
  collection: z.array(CodeableConceptNodeSchema).nullish(),
  typeTested: z
    .array(
      z.object({
        isDerived: z.boolean().nullish(),
        type: CodeableConceptNodeSchema.nullish(),
        preference: z.string().nullish(),
        container: z
          .object({
            material: CodeableConceptNodeSchema.nullish(),
            type: CodeableConceptNodeSchema.nullish(),
            cap: CodeableConceptNodeSchema.nullish(),
            description: z.string().nullish(),
            capacity: SimpleQuantityNodeSchema.nullish(),
            minimumVolumeQuantity: SimpleQuantityNodeSchema.nullish(),
            minimumVolumeString: z.string().nullish(),
            additive: z
              .array(z.object({ additiveCodeableConcept: CodeableConceptNodeSchema.nullish() }))
              .nullish(),
            preparation: z.string().nullish(),
          })
          .nullish(),
        requirement: z.string().nullish(),
        retentionTime: SimpleQuantityNodeSchema.nullish(),
        rejectionCriterion: z.array(CodeableConceptNodeSchema).nullish(),
        handling: z
          .array(
            z.object({
              temperatureQualifier: CodeableConceptNodeSchema.nullish(),
              temperatureRange: QuantityRangeNodeSchema.nullish(),
              maxDuration: SimpleQuantityNodeSchema.nullish(),
              instruction: z.string().nullish(),
            }),
          )
          .nullish(),
      }),
    )
    .nullish(),
});
export type SpecimenDefinitionNode = z.infer<typeof SpecimenDefinitionNodeSchema>;

const SearchDataSchema = z.object({
  searchFhirSpecimenDefinitions: z.object({
    total: z.number().nullish(),
    specimenDefinitions: z.array(SpecimenDefinitionNodeSchema),
  }),
});
const GetDataSchema = z.object({ getFhirSpecimenDefinition: SpecimenDefinitionNodeSchema.nullable() });
const CreateDataSchema = z.object({ createFhirSpecimenDefinition: SpecimenDefinitionNodeSchema });
const UpdateDataSchema = z.object({ updateFhirSpecimenDefinition: SpecimenDefinitionNodeSchema });
const DeleteDataSchema = z.object({ deleteFhirSpecimenDefinition: z.boolean() });

export const searchSpecimenDefinitions = (variables: {
  count: number;
  offset: number;
  sort?: string;
}): GraphQLOperation<z.infer<typeof SearchDataSchema>> => ({
  name: "SearchSpecimenDefinitions",
  query: `query SearchSpecimenDefinitions($count: Int!, $offset: Int!, $sort: String) {
    searchFhirSpecimenDefinitions(count: $count, offset: $offset, sort: $sort, total: ACCURATE) {
      total
      specimenDefinitions { ${LIST_FIELDS} }
    }
  }`,
  variables,
  schema: SearchDataSchema,
});

export const getSpecimenDefinition = (id: string): GraphQLOperation<z.infer<typeof GetDataSchema>> => ({
  name: "GetSpecimenDefinition",
  query: `query GetSpecimenDefinition($id: String!) { getFhirSpecimenDefinition(id: $id) { ${FIELDS} } }`,
  variables: { id },
  schema: GetDataSchema,
});

export const createSpecimenDefinition = (
  input: Record<string, unknown>,
): GraphQLOperation<z.infer<typeof CreateDataSchema>> => ({
  name: "CreateSpecimenDefinition",
  query: `mutation CreateSpecimenDefinition($input: FhirSpecimenDefinitionInput!) { createFhirSpecimenDefinition(input: $input) { ${FIELDS} } }`,
  variables: { input },
  schema: CreateDataSchema,
});

/** Merge-patch: an element sent as `null` is removed from the record, an element left out is kept. */
export const updateSpecimenDefinition = (
  id: string,
  input: Record<string, unknown>,
): GraphQLOperation<z.infer<typeof UpdateDataSchema>> => ({
  name: "UpdateSpecimenDefinition",
  query: `mutation UpdateSpecimenDefinition($id: String!, $input: FhirSpecimenDefinitionPatchInput!) { updateFhirSpecimenDefinition(id: $id, input: $input) { ${FIELDS} } }`,
  variables: { id, input },
  schema: UpdateDataSchema,
});

export const deleteSpecimenDefinition = (id: string): GraphQLOperation<z.infer<typeof DeleteDataSchema>> => ({
  name: "DeleteSpecimenDefinition",
  query: `mutation DeleteSpecimenDefinition($id: String!) { deleteFhirSpecimenDefinition(id: $id) }`,
  variables: { id },
  schema: DeleteDataSchema,
});

const ActivitySpecimenDataSchema = z.object({
  searchFhirActivityDefinitions: z.object({
    total: z.number().nullish(),
    activityDefinitions: z.array(
      z.object({
        id: z.string(),
        name: z.string().nullish(),
        title: z.string().nullish(),
        specimenRequirement: z.array(z.object({ reference: z.string().nullish() })).nullish(),
      }),
    ),
  }),
});

/**
 * The tests (ActivityDefinitions) and the specimen definitions each one asks for.
 */
export const searchActivityDefinitionSpecimens = (variables: {
  count: number;
  offset: number;
}): GraphQLOperation<z.infer<typeof ActivitySpecimenDataSchema>> => ({
  name: "SearchActivityDefinitionSpecimens",
  query: `query SearchActivityDefinitionSpecimens($count: Int!, $offset: Int!) {
    searchFhirActivityDefinitions(count: $count, offset: $offset, total: ACCURATE) {
      total
      activityDefinitions { id name title specimenRequirement { reference } }
    }
  }`,
  variables,
  schema: ActivitySpecimenDataSchema,
});

