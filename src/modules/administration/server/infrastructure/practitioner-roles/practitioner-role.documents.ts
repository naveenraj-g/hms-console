import { z } from "zod";
import type { GraphQLOperation } from "@/modules/shared/server/graphql";
import type { SearchParam } from "@/modules/shared/server/fhir/resource-service";
import { PractitionerRoleNodeSchema, FIELDS, LIST_FIELDS } from "./practitioner-role.nodes";

const SearchDataSchema = z.object({
  searchFhirPractitionerRoles: z.object({ total: z.number().nullish(), practitionerRoles: z.array(PractitionerRoleNodeSchema) }),
});
const GetDataSchema = z.object({ getFhirPractitionerRole: PractitionerRoleNodeSchema.nullable() });
const CreateDataSchema = z.object({ createFhirPractitionerRole: PractitionerRoleNodeSchema });
const UpdateDataSchema = z.object({ updateFhirPractitionerRole: PractitionerRoleNodeSchema });
const DeleteDataSchema = z.object({ deleteFhirPractitionerRole: z.boolean() });

/** FHIR search: parameters through `params`, `_sort`, paging. */
export const searchPractitionerRoles = (variables: {
  params?: SearchParam[];
  count: number;
  offset: number;
  sort?: string;
}): GraphQLOperation<z.infer<typeof SearchDataSchema>> => ({
  name: "SearchPractitionerRoles",
  query: `query SearchPractitionerRoles($params: [FhirSearchParamInput!], $count: Int!, $offset: Int!, $sort: String) {
    searchFhirPractitionerRoles(params: $params, count: $count, offset: $offset, sort: $sort, total: ACCURATE) {
      total
      practitionerRoles { ${LIST_FIELDS} }
    }
  }`,
  variables,
  schema: SearchDataSchema,
});

export const getPractitionerRole = (id: string): GraphQLOperation<z.infer<typeof GetDataSchema>> => ({
  name: "GetPractitionerRole",
  query: `query GetPractitionerRole($id: String!) { getFhirPractitionerRole(id: $id) { ${FIELDS} } }`,
  variables: { id },
  schema: GetDataSchema,
});

export const createPractitionerRole = (input: Record<string, unknown>): GraphQLOperation<z.infer<typeof CreateDataSchema>> => ({
  name: "CreatePractitionerRole",
  query: `mutation CreatePractitionerRole($input: FhirPractitionerRoleInput!) { createFhirPractitionerRole(input: $input) { ${FIELDS} } }`,
  variables: { input },
  schema: CreateDataSchema,
});

/** Merge-patch: an element sent as `null` is removed from the record, an element left out is kept. */
export const updatePractitionerRole = (id: string, input: Record<string, unknown>): GraphQLOperation<z.infer<typeof UpdateDataSchema>> => ({
  name: "UpdatePractitionerRole",
  query: `mutation UpdatePractitionerRole($id: String!, $input: FhirPractitionerRolePatchInput!) { updateFhirPractitionerRole(id: $id, input: $input) { ${FIELDS} } }`,
  variables: { id, input },
  schema: UpdateDataSchema,
});

export const deletePractitionerRole = (id: string): GraphQLOperation<z.infer<typeof DeleteDataSchema>> => ({
  name: "DeletePractitionerRole",
  query: `mutation DeletePractitionerRole($id: String!) { deleteFhirPractitionerRole(id: $id) }`,
  variables: { id },
  schema: DeleteDataSchema,
});
