import { z } from "zod";
import type { GraphQLOperation } from "@/modules/shared/server/graphql";
import type { SearchParam } from "@/modules/shared/server/fhir/resource-service";
import { DocumentReferenceNodeSchema, FIELDS, LIST_FIELDS } from "./document-reference.nodes";

const SearchDataSchema = z.object({
  searchFhirDocumentReferences: z.object({ total: z.number().nullish(), documentReferences: z.array(DocumentReferenceNodeSchema) }),
});
const GetDataSchema = z.object({ getFhirDocumentReference: DocumentReferenceNodeSchema.nullable() });
const CreateDataSchema = z.object({ createFhirDocumentReference: DocumentReferenceNodeSchema });
const UpdateDataSchema = z.object({ updateFhirDocumentReference: DocumentReferenceNodeSchema });
const DeleteDataSchema = z.object({ deleteFhirDocumentReference: z.boolean() });

/** FHIR search: parameters through `params`, `_sort`, paging. */
export const searchDocumentReferences = (variables: {
  params?: SearchParam[];
  count: number;
  offset: number;
  sort?: string;
}): GraphQLOperation<z.infer<typeof SearchDataSchema>> => ({
  name: "SearchDocumentReferences",
  query: `query SearchDocumentReferences($params: [FhirSearchParamInput!], $count: Int!, $offset: Int!, $sort: String) {
    searchFhirDocumentReferences(params: $params, count: $count, offset: $offset, sort: $sort, total: ACCURATE) {
      total
      documentReferences { ${LIST_FIELDS} }
    }
  }`,
  variables,
  schema: SearchDataSchema,
});

export const getDocumentReference = (id: string): GraphQLOperation<z.infer<typeof GetDataSchema>> => ({
  name: "GetDocumentReference",
  query: `query GetDocumentReference($id: String!) { getFhirDocumentReference(id: $id) { ${FIELDS} } }`,
  variables: { id },
  schema: GetDataSchema,
});

export const createDocumentReference = (input: Record<string, unknown>): GraphQLOperation<z.infer<typeof CreateDataSchema>> => ({
  name: "CreateDocumentReference",
  query: `mutation CreateDocumentReference($input: FhirDocumentReferenceInput!) { createFhirDocumentReference(input: $input) { ${FIELDS} } }`,
  variables: { input },
  schema: CreateDataSchema,
});

/** Merge-patch: an element sent as `null` is removed from the record, an element left out is kept. */
export const updateDocumentReference = (id: string, input: Record<string, unknown>): GraphQLOperation<z.infer<typeof UpdateDataSchema>> => ({
  name: "UpdateDocumentReference",
  query: `mutation UpdateDocumentReference($id: String!, $input: FhirDocumentReferencePatchInput!) { updateFhirDocumentReference(id: $id, input: $input) { ${FIELDS} } }`,
  variables: { id, input },
  schema: UpdateDataSchema,
});

export const deleteDocumentReference = (id: string): GraphQLOperation<z.infer<typeof DeleteDataSchema>> => ({
  name: "DeleteDocumentReference",
  query: `mutation DeleteDocumentReference($id: String!) { deleteFhirDocumentReference(id: $id) }`,
  variables: { id },
  schema: DeleteDataSchema,
});
