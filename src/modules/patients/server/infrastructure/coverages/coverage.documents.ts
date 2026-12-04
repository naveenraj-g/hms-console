import { z } from "zod";
import type { GraphQLOperation } from "@/modules/shared/server/graphql";
import type { SearchParam } from "@/modules/shared/server/fhir/resource-service";
import { CoverageNodeSchema, FIELDS, LIST_FIELDS } from "./coverage.nodes";

const SearchDataSchema = z.object({
  searchFhirCoverages: z.object({ total: z.number().nullish(), coverages: z.array(CoverageNodeSchema) }),
});
const GetDataSchema = z.object({ getFhirCoverage: CoverageNodeSchema.nullable() });
const CreateDataSchema = z.object({ createFhirCoverage: CoverageNodeSchema });
const UpdateDataSchema = z.object({ updateFhirCoverage: CoverageNodeSchema });
const DeleteDataSchema = z.object({ deleteFhirCoverage: z.boolean() });

/** FHIR search: parameters through `params`, `_sort`, paging. */
export const searchCoverages = (variables: {
  params?: SearchParam[];
  count: number;
  offset: number;
  sort?: string;
}): GraphQLOperation<z.infer<typeof SearchDataSchema>> => ({
  name: "SearchCoverages",
  query: `query SearchCoverages($params: [FhirSearchParamInput!], $count: Int!, $offset: Int!, $sort: String) {
    searchFhirCoverages(params: $params, count: $count, offset: $offset, sort: $sort, total: ACCURATE) {
      total
      coverages { ${LIST_FIELDS} }
    }
  }`,
  variables,
  schema: SearchDataSchema,
});

export const getCoverage = (id: string): GraphQLOperation<z.infer<typeof GetDataSchema>> => ({
  name: "GetCoverage",
  query: `query GetCoverage($id: String!) { getFhirCoverage(id: $id) { ${FIELDS} } }`,
  variables: { id },
  schema: GetDataSchema,
});

export const createCoverage = (input: Record<string, unknown>): GraphQLOperation<z.infer<typeof CreateDataSchema>> => ({
  name: "CreateCoverage",
  query: `mutation CreateCoverage($input: FhirCoverageInput!) { createFhirCoverage(input: $input) { ${FIELDS} } }`,
  variables: { input },
  schema: CreateDataSchema,
});

/** Merge-patch: an element sent as `null` is removed from the record, an element left out is kept. */
export const updateCoverage = (id: string, input: Record<string, unknown>): GraphQLOperation<z.infer<typeof UpdateDataSchema>> => ({
  name: "UpdateCoverage",
  query: `mutation UpdateCoverage($id: String!, $input: FhirCoveragePatchInput!) { updateFhirCoverage(id: $id, input: $input) { ${FIELDS} } }`,
  variables: { id, input },
  schema: UpdateDataSchema,
});

export const deleteCoverage = (id: string): GraphQLOperation<z.infer<typeof DeleteDataSchema>> => ({
  name: "DeleteCoverage",
  query: `mutation DeleteCoverage($id: String!) { deleteFhirCoverage(id: $id) }`,
  variables: { id },
  schema: DeleteDataSchema,
});
