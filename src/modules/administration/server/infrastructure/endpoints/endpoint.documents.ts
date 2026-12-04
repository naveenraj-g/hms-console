import { z } from "zod";
import type { GraphQLOperation } from "@/modules/shared/server/graphql";
import type { SearchParam } from "@/modules/shared/server/fhir/resource-service";
import { EndpointNodeSchema, FIELDS, LIST_FIELDS } from "./endpoint.nodes";

const SearchDataSchema = z.object({
  searchFhirEndpoints: z.object({ total: z.number().nullish(), endpoints: z.array(EndpointNodeSchema) }),
});
const GetDataSchema = z.object({ getFhirEndpoint: EndpointNodeSchema.nullable() });
const CreateDataSchema = z.object({ createFhirEndpoint: EndpointNodeSchema });
const UpdateDataSchema = z.object({ updateFhirEndpoint: EndpointNodeSchema });
const DeleteDataSchema = z.object({ deleteFhirEndpoint: z.boolean() });

/** FHIR search: parameters through `params`, `_sort`, paging. */
export const searchEndpoints = (variables: {
  params?: SearchParam[];
  count: number;
  offset: number;
  sort?: string;
}): GraphQLOperation<z.infer<typeof SearchDataSchema>> => ({
  name: "SearchEndpoints",
  query: `query SearchEndpoints($params: [FhirSearchParamInput!], $count: Int!, $offset: Int!, $sort: String) {
    searchFhirEndpoints(params: $params, count: $count, offset: $offset, sort: $sort, total: ACCURATE) {
      total
      endpoints { ${LIST_FIELDS} }
    }
  }`,
  variables,
  schema: SearchDataSchema,
});

export const getEndpoint = (id: string): GraphQLOperation<z.infer<typeof GetDataSchema>> => ({
  name: "GetEndpoint",
  query: `query GetEndpoint($id: String!) { getFhirEndpoint(id: $id) { ${FIELDS} } }`,
  variables: { id },
  schema: GetDataSchema,
});

export const createEndpoint = (input: Record<string, unknown>): GraphQLOperation<z.infer<typeof CreateDataSchema>> => ({
  name: "CreateEndpoint",
  query: `mutation CreateEndpoint($input: FhirEndpointInput!) { createFhirEndpoint(input: $input) { ${FIELDS} } }`,
  variables: { input },
  schema: CreateDataSchema,
});

/** Merge-patch: an element sent as `null` is removed from the record, an element left out is kept. */
export const updateEndpoint = (id: string, input: Record<string, unknown>): GraphQLOperation<z.infer<typeof UpdateDataSchema>> => ({
  name: "UpdateEndpoint",
  query: `mutation UpdateEndpoint($id: String!, $input: FhirEndpointPatchInput!) { updateFhirEndpoint(id: $id, input: $input) { ${FIELDS} } }`,
  variables: { id, input },
  schema: UpdateDataSchema,
});

export const deleteEndpoint = (id: string): GraphQLOperation<z.infer<typeof DeleteDataSchema>> => ({
  name: "DeleteEndpoint",
  query: `mutation DeleteEndpoint($id: String!) { deleteFhirEndpoint(id: $id) }`,
  variables: { id },
  schema: DeleteDataSchema,
});
