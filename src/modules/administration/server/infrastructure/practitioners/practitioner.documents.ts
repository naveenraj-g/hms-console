import { z } from "zod";
import type { GraphQLOperation } from "@/modules/shared/server/graphql";
import type { SearchParam } from "@/modules/shared/server/fhir/resource-service";
import { userLinkDocuments } from "@/modules/shared/server/fhir/user-link";
import { PractitionerNodeSchema, FIELDS, LIST_FIELDS } from "./practitioner.nodes";

const SearchResultSchema = z.object({ total: z.number().nullish(), practitioners: z.array(PractitionerNodeSchema) });
const SearchDataSchema = z.object({ searchFhirPractitioners: SearchResultSchema });
const SearchMineDataSchema = z.object({ searchMyFhirPractitioners: SearchResultSchema });
const GetDataSchema = z.object({ getFhirPractitioner: PractitionerNodeSchema.nullable() });
const CreateDataSchema = z.object({ createFhirPractitioner: PractitionerNodeSchema });
const UpdateDataSchema = z.object({ updateFhirPractitioner: PractitionerNodeSchema });
const DeleteDataSchema = z.object({ deleteFhirPractitioner: z.boolean() });

/** FHIR search: parameters through `params`, `_sort`, paging. */
export const searchPractitioners = (variables: {
  params?: SearchParam[];
  count: number;
  offset: number;
  sort?: string;
}): GraphQLOperation<z.infer<typeof SearchDataSchema>> => ({
  name: "SearchPractitioners",
  query: `query SearchPractitioners($params: [FhirSearchParamInput!], $count: Int!, $offset: Int!, $sort: String) {
    searchFhirPractitioners(params: $params, count: $count, offset: $offset, sort: $sort, total: ACCURATE) {
      total
      practitioners { ${LIST_FIELDS} }
    }
  }`,
  variables,
  schema: SearchDataSchema,
});

/** The same search, limited to the practitioners linked to the calling user (`searchMyFhirPractitioners`, needs `practitioner:read`). */
export const searchMyPractitioners = (variables: {
  params?: SearchParam[];
  count: number;
  offset: number;
  sort?: string;
}): GraphQLOperation<z.infer<typeof SearchMineDataSchema>> => ({
  name: "SearchMyPractitioners",
  query: `query SearchMyPractitioners($params: [FhirSearchParamInput!], $count: Int!, $offset: Int!, $sort: String) {
    searchMyFhirPractitioners(params: $params, count: $count, offset: $offset, sort: $sort, total: ACCURATE) {
      total
      practitioners { ${LIST_FIELDS} }
    }
  }`,
  variables,
  schema: SearchMineDataSchema,
});

export const getPractitioner = (id: string): GraphQLOperation<z.infer<typeof GetDataSchema>> => ({
  name: "GetPractitioner",
  query: `query GetPractitioner($id: String!) { getFhirPractitioner(id: $id) { ${FIELDS} } }`,
  variables: { id },
  schema: GetDataSchema,
});

export const createPractitioner = (input: Record<string, unknown>): GraphQLOperation<z.infer<typeof CreateDataSchema>> => ({
  name: "CreatePractitioner",
  query: `mutation CreatePractitioner($input: FhirPractitionerInput!) { createFhirPractitioner(input: $input) { ${FIELDS} } }`,
  variables: { input },
  schema: CreateDataSchema,
});

/** Get, link and unlink of the IAM user behind a practitioner (`practitioner:read`, `practitioner:link`). */
export const practitionerUserLink = userLinkDocuments("Practitioner");

/** Merge-patch: an element sent as `null` is removed from the record, an element left out is kept. */
export const updatePractitioner = (id: string, input: Record<string, unknown>): GraphQLOperation<z.infer<typeof UpdateDataSchema>> => ({
  name: "UpdatePractitioner",
  query: `mutation UpdatePractitioner($id: String!, $input: FhirPractitionerPatchInput!) { updateFhirPractitioner(id: $id, input: $input) { ${FIELDS} } }`,
  variables: { id, input },
  schema: UpdateDataSchema,
});

export const deletePractitioner = (id: string): GraphQLOperation<z.infer<typeof DeleteDataSchema>> => ({
  name: "DeletePractitioner",
  query: `mutation DeletePractitioner($id: String!) { deleteFhirPractitioner(id: $id) }`,
  variables: { id },
  schema: DeleteDataSchema,
});

const NamesSchema = z.object({
  searchFhirPractitioners: z.object({ practitioners: z.array(z.object({ id: z.string(), name: z.unknown() })) }),
});

export const practitionerNames = (): GraphQLOperation<z.infer<typeof NamesSchema>> => ({
  name: "PractitionerNames",
  query: `query PractitionerNames { searchFhirPractitioners(count: 100, offset: 0) { practitioners { id name { text prefix given family } } } }`,
  variables: {},
  schema: NamesSchema,
});

/** The user link of several practitioners in ONE request (an alias each). */
export const practitionerUserLinks = (ids: string[]): GraphQLOperation<Record<string, { resourceId: string; userId?: string | null }>> => ({
  name: "PractitionerUserLinks",
  query: `query PractitionerUserLinks(${ids.map((_, i) => `$id${i}: String!`).join(", ")}) {
    ${ids.map((_, i) => `link${i}: getFhirPractitionerUserLink(id: $id${i}) { resourceId userId }`).join("\n")}
  }`,
  variables: Object.fromEntries(ids.map((id, i) => [`id${i}`, id])),
  schema: z.record(z.string(), z.object({ resourceId: z.string(), userId: z.string().nullish() })),
});
