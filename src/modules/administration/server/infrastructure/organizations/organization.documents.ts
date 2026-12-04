import { z } from "zod";
import {
  ADDRESS,
  CODEABLE_CONCEPT,
  CONTACT_POINT,
  HUMAN_NAME,
  IDENTIFIER,
  REFERENCE,
} from "@/modules/shared/server/fhir/fragments";
import {
  AddressNodeSchema,
  CodeableConceptNodeSchema,
  ContactPointNodeSchema,
  HumanNameNodeSchema,
  IdentifierNodeSchema,
  ReferenceNodeSchema,
} from "@/modules/shared/server/fhir/nodes";
import type { GraphQLOperation } from "@/modules/shared/server/graphql";

/**
 * GraphQL documents for Organization on the FHIR gateway, and the shape of what comes back. The gateway
 * speaks genuine FHIR R4 JSON, so the fields below are FHIR element names. GraphQL returns `null` for a
 * missing value, hence `nullish` everywhere. The table only needs a few elements; one record needs all.
 */
const LIST_FIELDS = `
  id
  meta { lastUpdated }
  active
  name
  telecom { ${CONTACT_POINT} }
  address { ${ADDRESS} }
`;

const FIELDS = `
  id
  meta { lastUpdated }
  active
  name
  alias
  type { ${CODEABLE_CONCEPT} }
  partOf { ${REFERENCE} }
  endpoint { ${REFERENCE} }
  identifier { ${IDENTIFIER} }
  telecom { ${CONTACT_POINT} }
  address { ${ADDRESS} }
  contact {
    purpose { ${CODEABLE_CONCEPT} }
    name { ${HUMAN_NAME} }
    telecom { ${CONTACT_POINT} }
    address { ${ADDRESS} }
  }
`;

export const OrganizationNodeSchema = z.object({
  id: z.string(),
  meta: z.object({ lastUpdated: z.string().nullish() }).nullish(),
  active: z.boolean().nullish(),
  name: z.string().nullish(),
  alias: z.array(z.string()).nullish(),
  type: z.array(CodeableConceptNodeSchema).nullish(),
  partOf: ReferenceNodeSchema.nullish(),
  endpoint: z.array(ReferenceNodeSchema).nullish(),
  identifier: z.array(IdentifierNodeSchema).nullish(),
  telecom: z.array(ContactPointNodeSchema).nullish(),
  address: z.array(AddressNodeSchema).nullish(),
  contact: z
    .array(
      z.object({
        purpose: CodeableConceptNodeSchema.nullish(),
        name: HumanNameNodeSchema.nullish(),
        telecom: z.array(ContactPointNodeSchema).nullish(),
        address: AddressNodeSchema.nullish(),
      }),
    )
    .nullish(),
});
export type OrganizationNode = z.infer<typeof OrganizationNodeSchema>;

const SearchDataSchema = z.object({
  searchFhirOrganizations: z.object({
    total: z.number().nullish(),
    organizations: z.array(OrganizationNodeSchema),
  }),
});
const GetDataSchema = z.object({ getFhirOrganization: OrganizationNodeSchema.nullable() });
const CreateDataSchema = z.object({ createFhirOrganization: OrganizationNodeSchema });
const UpdateDataSchema = z.object({ updateFhirOrganization: OrganizationNodeSchema });
const DeleteDataSchema = z.object({ deleteFhirOrganization: z.boolean() });

/** FHIR search: `name:contains` (through `params`) matches anywhere in the name; `count`/`offset` page; `sort` is FHIR `_sort`. */
export const searchOrganizations = (variables: {
  /** FHIR `params` pairs sent as they are, e.g. `{ name: "name:contains", value: "clinic" }`. */
  params?: { name: string; value: string }[];
  active?: boolean;
  count: number;
  offset: number;
  sort?: string;
}): GraphQLOperation<z.infer<typeof SearchDataSchema>> => ({
  name: "SearchOrganizations",
  query: `query SearchOrganizations($params: [FhirSearchParamInput!], $active: Boolean, $count: Int!, $offset: Int!, $sort: String) {
    searchFhirOrganizations(params: $params, active: $active, count: $count, offset: $offset, sort: $sort, total: ACCURATE) {
      total
      organizations { ${LIST_FIELDS} }
    }
  }`,
  variables,
  schema: SearchDataSchema,
});

export const getOrganization = (id: string): GraphQLOperation<z.infer<typeof GetDataSchema>> => ({
  name: "GetOrganization",
  query: `query GetOrganization($id: String!) {
    getFhirOrganization(id: $id) { ${FIELDS} }
  }`,
  variables: { id },
  schema: GetDataSchema,
});

export const createOrganization = (input: Record<string, unknown>): GraphQLOperation<z.infer<typeof CreateDataSchema>> => ({
  name: "CreateOrganization",
  query: `mutation CreateOrganization($input: FhirOrganizationInput!) {
    createFhirOrganization(input: $input) { ${FIELDS} }
  }`,
  variables: { input },
  schema: CreateDataSchema,
});

/** Merge-patch: an element sent as `null` is removed from the record, an element left out is kept. */
export const updateOrganization = (id: string, input: Record<string, unknown>): GraphQLOperation<z.infer<typeof UpdateDataSchema>> => ({
  name: "UpdateOrganization",
  query: `mutation UpdateOrganization($id: String!, $input: FhirOrganizationPatchInput!) {
    updateFhirOrganization(id: $id, input: $input) { ${FIELDS} }
  }`,
  variables: { id, input },
  schema: UpdateDataSchema,
});

export const deleteOrganization = (id: string): GraphQLOperation<z.infer<typeof DeleteDataSchema>> => ({
  name: "DeleteOrganization",
  query: `mutation DeleteOrganization($id: String!) {
    deleteFhirOrganization(id: $id)
  }`,
  variables: { id },
  schema: DeleteDataSchema,
});

/** What the tree needs of an organization: its name, state, kind and parent. */
const TREE_FIELDS = `
  id
  active
  name
  partOf { reference }
  type { text coding { display } }
`;
export const OrganizationTreeRecordSchema = z.object({
  id: z.string(),
  active: z.boolean().nullish(),
  name: z.string().nullish(),
  partOf: z.object({ reference: z.string().nullish() }).nullish(),
  type: z.array(z.object({ text: z.string().nullish(), coding: z.array(z.object({ display: z.string().nullish() })).nullish() })).nullish(),
});
export type OrganizationTreeRecord = z.infer<typeof OrganizationTreeRecordSchema>;

const ChildrenDataSchema = z.object({
  searchFhirOrganizations: z.object({ total: z.number().nullish(), organizations: z.array(OrganizationTreeRecordSchema) }),
});

/**
 * The organizations directly inside `parent` ("Organization/12"), or the roots (those with no parent) when it is
 * null, by name. `partof:missing=true` is the FHIR way to ask for "has no partOf".
 */
export const searchOrganizationChildren = (variables: { parent: string | null; count: number; offset: number }): GraphQLOperation<z.infer<typeof ChildrenDataSchema>> => ({
  name: "SearchOrganizationChildren",
  query: `query SearchOrganizationChildren($params: [FhirSearchParamInput!], $count: Int!, $offset: Int!) {
    searchFhirOrganizations(params: $params, count: $count, offset: $offset, sort: "name", total: ACCURATE) {
      total
      organizations { ${TREE_FIELDS} }
    }
  }`,
  variables: {
    params: [variables.parent ? { name: "partof", value: variables.parent } : { name: "partof:missing", value: "true" }],
    count: variables.count,
    offset: variables.offset,
  },
  schema: ChildrenDataSchema,
});

const ChainDataSchema = z.object({
  searchFhirOrganizations: z.object({
    organizations: z.array(OrganizationTreeRecordSchema),
    includedOrganizations: z.array(OrganizationTreeRecordSchema).nullish(),
  }),
});

/** The organization and, through `_include:iterate=Organization:partof`, its whole chain of parents in one read. */
export const searchOrganizationChain = (id: string): GraphQLOperation<z.infer<typeof ChainDataSchema>> => ({
  name: "SearchOrganizationChain",
  query: `query SearchOrganizationChain($params: [FhirSearchParamInput!]) {
    searchFhirOrganizations(params: $params, count: 1) {
      organizations { ${TREE_FIELDS} }
      includedOrganizations { ${TREE_FIELDS} }
    }
  }`,
  variables: { params: [{ name: "_id", value: id }, { name: "_include:iterate", value: "Organization:partof" }] },
  schema: ChainDataSchema,
});

const DescendantsDataSchema = z.object({
  searchFhirOrganizations: z.object({ total: z.number().nullish(), organizations: z.array(z.object({ id: z.string() })) }),
});

/** The ids of everything inside an organization, at any depth (`partof:below`), one page. */
export const searchOrganizationDescendants = (variables: { id: string; count: number; offset: number }): GraphQLOperation<z.infer<typeof DescendantsDataSchema>> => ({
  name: "SearchOrganizationDescendants",
  query: `query SearchOrganizationDescendants($params: [FhirSearchParamInput!], $count: Int!, $offset: Int!) {
    searchFhirOrganizations(params: $params, count: $count, offset: $offset, total: ACCURATE) {
      total
      organizations { id }
    }
  }`,
  variables: { params: [{ name: "partof:below", value: `Organization/${variables.id}` }], count: variables.count, offset: variables.offset },
  schema: DescendantsDataSchema,
});
