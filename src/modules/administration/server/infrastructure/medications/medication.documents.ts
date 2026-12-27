import { z } from "zod";
import { CODEABLE_CONCEPT, IDENTIFIER, META, REFERENCE } from "@/modules/shared/server/fhir/fragments";
import {
  CodeableConceptNodeSchema,
  IdentifierNodeSchema,
  MetaNodeSchema,
  ReferenceNodeSchema,
} from "@/modules/shared/server/fhir/nodes";
import type { GraphQLOperation } from "@/modules/shared/server/graphql";

/** GraphQL documents for Medication on the FHIR gateway (FHIR R4 element names). */
const QUANTITY = "value unit system code";
const RATIO = `numerator { ${QUANTITY} } denominator { ${QUANTITY} }`;

const LIST_FIELDS = `
  id
  meta { lastUpdated }
  status
  code { ${CODEABLE_CONCEPT} }
  form { ${CODEABLE_CONCEPT} }
  manufacturer { ${REFERENCE} }
  identifier { ${IDENTIFIER} }
  ingredient { isActive itemCodeableConcept { ${CODEABLE_CONCEPT} } itemReference { ${REFERENCE} } }
`;

const FIELDS = `
  id
  meta { ${META} }
  identifier { ${IDENTIFIER} }
  code { ${CODEABLE_CONCEPT} }
  status
  manufacturer { ${REFERENCE} }
  form { ${CODEABLE_CONCEPT} }
  amount { ${RATIO} }
  ingredient {
    isActive
    itemCodeableConcept { ${CODEABLE_CONCEPT} }
    itemReference { ${REFERENCE} }
    strength { ${RATIO} }
  }
  batch { lotNumber expirationDate }
`;

const QuantityNodeSchema = z.object({
  value: z.union([z.number(), z.string()]).nullish(),
  unit: z.string().nullish(),
  system: z.string().nullish(),
  code: z.string().nullish(),
});
const RatioNodeSchema = z.object({
  numerator: QuantityNodeSchema.nullish(),
  denominator: QuantityNodeSchema.nullish(),
});

export const MedicationNodeSchema = z.object({
  id: z.string(),
  meta: MetaNodeSchema.nullish(),
  identifier: z.array(IdentifierNodeSchema).nullish(),
  code: CodeableConceptNodeSchema.nullish(),
  status: z.string().nullish(),
  manufacturer: ReferenceNodeSchema.nullish(),
  form: CodeableConceptNodeSchema.nullish(),
  amount: RatioNodeSchema.nullish(),
  ingredient: z
    .array(
      z.object({
        isActive: z.boolean().nullish(),
        itemCodeableConcept: CodeableConceptNodeSchema.nullish(),
        itemReference: ReferenceNodeSchema.nullish(),
        strength: RatioNodeSchema.nullish(),
      }),
    )
    .nullish(),
  batch: z.object({ lotNumber: z.string().nullish(), expirationDate: z.string().nullish() }).nullish(),
});
export type MedicationNode = z.infer<typeof MedicationNodeSchema>;

const SearchDataSchema = z.object({
  searchFhirMedications: z.object({ total: z.number().nullish(), medications: z.array(MedicationNodeSchema) }),
});
const GetDataSchema = z.object({ getFhirMedication: MedicationNodeSchema.nullable() });
const CreateDataSchema = z.object({ createFhirMedication: MedicationNodeSchema });
const UpdateDataSchema = z.object({ updateFhirMedication: MedicationNodeSchema });
const DeleteDataSchema = z.object({ deleteFhirMedication: z.boolean() });

export const searchMedications = (variables: {
  params?: { name: string; value: string }[];
  count: number;
  offset: number;
  sort?: string;
}): GraphQLOperation<z.infer<typeof SearchDataSchema>> => ({
  name: "SearchMedications",
  query: `query SearchMedications($params: [FhirSearchParamInput!], $count: Int!, $offset: Int!, $sort: String) {
    searchFhirMedications(params: $params, count: $count, offset: $offset, sort: $sort, total: ACCURATE) {
      total
      medications { ${LIST_FIELDS} }
    }
  }`,
  variables,
  schema: SearchDataSchema,
});

export const getMedication = (id: string): GraphQLOperation<z.infer<typeof GetDataSchema>> => ({
  name: "GetMedication",
  query: `query GetMedication($id: String!) { getFhirMedication(id: $id) { ${FIELDS} } }`,
  variables: { id },
  schema: GetDataSchema,
});

export const createMedication = (
  input: Record<string, unknown>,
): GraphQLOperation<z.infer<typeof CreateDataSchema>> => ({
  name: "CreateMedication",
  query: `mutation CreateMedication($input: FhirMedicationInput!) { createFhirMedication(input: $input) { ${FIELDS} } }`,
  variables: { input },
  schema: CreateDataSchema,
});

/** Merge-patch: an element sent as `null` is removed from the record, an element left out is kept. */
export const updateMedication = (
  id: string,
  input: Record<string, unknown>,
): GraphQLOperation<z.infer<typeof UpdateDataSchema>> => ({
  name: "UpdateMedication",
  query: `mutation UpdateMedication($id: String!, $input: FhirMedicationPatchInput!) { updateFhirMedication(id: $id, input: $input) { ${FIELDS} } }`,
  variables: { id, input },
  schema: UpdateDataSchema,
});

export const deleteMedication = (id: string): GraphQLOperation<z.infer<typeof DeleteDataSchema>> => ({
  name: "DeleteMedication",
  query: `mutation DeleteMedication($id: String!) { deleteFhirMedication(id: $id) }`,
  variables: { id },
  schema: DeleteDataSchema,
});
