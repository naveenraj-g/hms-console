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
const QUANTITY = "value unit";
const RATIO = `numerator { ${QUANTITY} } denominator { ${QUANTITY} }`;

const LIST_FIELDS = `
  id
  meta { lastUpdated }
  status
  code { ${CODEABLE_CONCEPT} }
  form { ${CODEABLE_CONCEPT} }
  manufacturer { ${REFERENCE} }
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
  ingredient {
    isActive
    itemCodeableConcept { ${CODEABLE_CONCEPT} }
    itemReference { ${REFERENCE} }
    strength { ${RATIO} }
  }
  batch { lotNumber expirationDate }
`;

const QuantityNodeSchema = z.object({ value: z.union([z.number(), z.string()]).nullish(), unit: z.string().nullish() });

export const MedicationNodeSchema = z.object({
  id: z.string(),
  meta: MetaNodeSchema.nullish(),
  identifier: z.array(IdentifierNodeSchema).nullish(),
  code: CodeableConceptNodeSchema.nullish(),
  status: z.string().nullish(),
  manufacturer: ReferenceNodeSchema.nullish(),
  form: CodeableConceptNodeSchema.nullish(),
  ingredient: z
    .array(
      z.object({
        isActive: z.boolean().nullish(),
        itemCodeableConcept: CodeableConceptNodeSchema.nullish(),
        itemReference: ReferenceNodeSchema.nullish(),
        strength: z
          .object({ numerator: QuantityNodeSchema.nullish(), denominator: QuantityNodeSchema.nullish() })
          .nullish(),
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

export const searchMedications = (variables: {
  count: number;
  offset: number;
  sort?: string;
}): GraphQLOperation<z.infer<typeof SearchDataSchema>> => ({
  name: "SearchMedications",
  query: `query SearchMedications($count: Int!, $offset: Int!, $sort: String) {
    searchFhirMedications(count: $count, offset: $offset, sort: $sort, total: ACCURATE) {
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
