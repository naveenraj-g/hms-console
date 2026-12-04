import { z } from "zod";
import { ADDRESS, CODEABLE_CONCEPT, CONTACT_POINT, IDENTIFIER, REFERENCE } from "@/modules/shared/server/fhir/fragments";
import {
  AddressNodeSchema,
  CodeableConceptNodeSchema,
  CodingNodeSchema,
  ContactPointNodeSchema,
  IdentifierNodeSchema,
  ReferenceNodeSchema,
} from "@/modules/shared/server/fhir/nodes";
import type { GraphQLOperation } from "@/modules/shared/server/graphql";

/**
 * GraphQL documents for Location on the FHIR gateway (FHIR R4 element names) and the shape of what comes back.
 * GraphQL returns `null` for a missing value, hence `nullish`. The table needs a few elements; one record needs all.
 */
const LIST_FIELDS = `
  id
  meta { lastUpdated }
  status
  name
  physicalType { ${CODEABLE_CONCEPT} }
  telecom { ${CONTACT_POINT} }
  address { ${ADDRESS} }
`;

export const FIELDS = `
  id
  meta { lastUpdated }
  status
  operationalStatus { system code display }
  name
  alias
  description
  mode
  type { ${CODEABLE_CONCEPT} }
  physicalType { ${CODEABLE_CONCEPT} }
  identifier { ${IDENTIFIER} }
  telecom { ${CONTACT_POINT} }
  address { ${ADDRESS} }
  position { longitude latitude altitude }
  managingOrganization { ${REFERENCE} }
  partOf { ${REFERENCE} }
  hoursOfOperation { daysOfWeek allDay openingTime closingTime }
  availabilityExceptions
  endpoint { ${REFERENCE} }
`;

export const LocationNodeSchema = z.object({
  id: z.string(),
  meta: z.object({ lastUpdated: z.string().nullish() }).nullish(),
  status: z.string().nullish(),
  operationalStatus: CodingNodeSchema.nullish(),
  name: z.string().nullish(),
  alias: z.array(z.string()).nullish(),
  description: z.string().nullish(),
  mode: z.string().nullish(),
  type: z.array(CodeableConceptNodeSchema).nullish(),
  physicalType: CodeableConceptNodeSchema.nullish(),
  identifier: z.array(IdentifierNodeSchema).nullish(),
  telecom: z.array(ContactPointNodeSchema).nullish(),
  address: AddressNodeSchema.nullish(),
  position: z.object({ longitude: z.number().nullish(), latitude: z.number().nullish(), altitude: z.number().nullish() }).nullish(),
  managingOrganization: ReferenceNodeSchema.nullish(),
  partOf: ReferenceNodeSchema.nullish(),
  hoursOfOperation: z
    .array(
      z.object({
        daysOfWeek: z.array(z.string()).nullish(),
        allDay: z.boolean().nullish(),
        openingTime: z.string().nullish(),
        closingTime: z.string().nullish(),
      }),
    )
    .nullish(),
  availabilityExceptions: z.string().nullish(),
  endpoint: z.array(ReferenceNodeSchema).nullish(),
});
export type LocationNode = z.infer<typeof LocationNodeSchema>;

const SearchDataSchema = z.object({
  searchFhirLocations: z.object({ total: z.number().nullish(), locations: z.array(LocationNodeSchema) }),
});
const GetDataSchema = z.object({ getFhirLocation: LocationNodeSchema.nullable() });
const CreateDataSchema = z.object({ createFhirLocation: LocationNodeSchema });
const UpdateDataSchema = z.object({ updateFhirLocation: LocationNodeSchema });
const DeleteDataSchema = z.object({ deleteFhirLocation: z.boolean() });

/** FHIR search: `name:contains` (through `params`), `status` (comma separated = any of), `_sort`, paging. */
export const searchLocations = (variables: {
  params?: { name: string; value: string }[];
  status?: string;
  count: number;
  offset: number;
  sort?: string;
}): GraphQLOperation<z.infer<typeof SearchDataSchema>> => ({
  name: "SearchLocations",
  query: `query SearchLocations($params: [FhirSearchParamInput!], $status: String, $count: Int!, $offset: Int!, $sort: String) {
    searchFhirLocations(params: $params, status: $status, count: $count, offset: $offset, sort: $sort, total: ACCURATE) {
      total
      locations { ${LIST_FIELDS} }
    }
  }`,
  variables,
  schema: SearchDataSchema,
});

export const getLocation = (id: string): GraphQLOperation<z.infer<typeof GetDataSchema>> => ({
  name: "GetLocation",
  query: `query GetLocation($id: String!) { getFhirLocation(id: $id) { ${FIELDS} } }`,
  variables: { id },
  schema: GetDataSchema,
});

export const createLocation = (input: Record<string, unknown>): GraphQLOperation<z.infer<typeof CreateDataSchema>> => ({
  name: "CreateLocation",
  query: `mutation CreateLocation($input: FhirLocationInput!) { createFhirLocation(input: $input) { ${FIELDS} } }`,
  variables: { input },
  schema: CreateDataSchema,
});

/** Merge-patch: an element sent as `null` is removed from the record, an element left out is kept. */
export const updateLocation = (id: string, input: Record<string, unknown>): GraphQLOperation<z.infer<typeof UpdateDataSchema>> => ({
  name: "UpdateLocation",
  query: `mutation UpdateLocation($id: String!, $input: FhirLocationPatchInput!) { updateFhirLocation(id: $id, input: $input) { ${FIELDS} } }`,
  variables: { id, input },
  schema: UpdateDataSchema,
});

export const deleteLocation = (id: string): GraphQLOperation<z.infer<typeof DeleteDataSchema>> => ({
  name: "DeleteLocation",
  query: `mutation DeleteLocation($id: String!) { deleteFhirLocation(id: $id) }`,
  variables: { id },
  schema: DeleteDataSchema,
});

/** What the tree needs of a location: its name, state, kind, bed status and parent. */
const TREE_FIELDS = `
  id
  status
  name
  physicalType { text coding { system code display } }
  operationalStatus { code }
  partOf { reference }
`;
export const LocationTreeRecordSchema = z.object({
  id: z.string(),
  status: z.string().nullish(),
  name: z.string().nullish(),
  physicalType: z.object({ text: z.string().nullish(), coding: z.array(z.object({ system: z.string().nullish(), code: z.string().nullish(), display: z.string().nullish() })).nullish() }).nullish(),
  operationalStatus: z.object({ code: z.string().nullish() }).nullish(),
  partOf: z.object({ reference: z.string().nullish() }).nullish(),
});
export type LocationTreeRecord = z.infer<typeof LocationTreeRecordSchema>;

const ChildrenDataSchema = z.object({
  searchFhirLocations: z.object({ total: z.number().nullish(), locations: z.array(LocationTreeRecordSchema) }),
});

/** The locations directly inside `parent` ("Location/12"), or the roots (no parent) when null, by name. */
export const searchLocationChildren = (variables: { parent: string | null; count: number; offset: number }): GraphQLOperation<z.infer<typeof ChildrenDataSchema>> => ({
  name: "SearchLocationChildren",
  query: `query SearchLocationChildren($params: [FhirSearchParamInput!], $count: Int!, $offset: Int!) {
    searchFhirLocations(params: $params, count: $count, offset: $offset, sort: "name", total: ACCURATE) {
      total
      locations { ${TREE_FIELDS} }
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
  searchFhirLocations: z.object({
    locations: z.array(LocationTreeRecordSchema),
    includedLocations: z.array(LocationTreeRecordSchema).nullish(),
  }),
});

/** The location and, through `_include:iterate=Location:partof`, its whole chain of parents in one read. */
export const searchLocationChain = (id: string): GraphQLOperation<z.infer<typeof ChainDataSchema>> => ({
  name: "SearchLocationChain",
  query: `query SearchLocationChain($params: [FhirSearchParamInput!]) {
    searchFhirLocations(params: $params, count: 1) {
      locations { ${TREE_FIELDS} }
      includedLocations { ${TREE_FIELDS} }
    }
  }`,
  variables: { params: [{ name: "_id", value: id }, { name: "_include:iterate", value: "Location:partof" }] },
  schema: ChainDataSchema,
});

const DescendantsDataSchema = z.object({
  searchFhirLocations: z.object({ total: z.number().nullish(), locations: z.array(z.object({ id: z.string() })) }),
});

/** The ids of everything inside a location, at any depth (`partof:below`), one page. */
export const searchLocationDescendants = (variables: { id: string; count: number; offset: number }): GraphQLOperation<z.infer<typeof DescendantsDataSchema>> => ({
  name: "SearchLocationDescendants",
  query: `query SearchLocationDescendants($params: [FhirSearchParamInput!], $count: Int!, $offset: Int!) {
    searchFhirLocations(params: $params, count: $count, offset: $offset, total: ACCURATE) {
      total
      locations { id }
    }
  }`,
  variables: { params: [{ name: "partof:below", value: `Location/${variables.id}` }], count: variables.count, offset: variables.offset },
  schema: DescendantsDataSchema,
});

const ContextDataSchema = z.object({
  record: LocationNodeSchema.nullable(),
  chain: z.object({ locations: z.array(LocationTreeRecordSchema), includedLocations: z.array(LocationTreeRecordSchema).nullish() }),
  children: z.object({ total: z.number().nullish(), locations: z.array(LocationTreeRecordSchema) }),
});

/**
 * One request for everything the location screen shows: the full record, its chain of parents and the first page of
 * what is directly inside it. GraphQL lets the three reads travel together (aliased), so opening a location is one
 * round trip, not three.
 */
export const locationContext = (variables: { id: string; count: number; offset: number }): GraphQLOperation<z.infer<typeof ContextDataSchema>> => ({
  name: "LocationContext",
  query: `query LocationContext($id: String!, $chain: [FhirSearchParamInput!], $inside: [FhirSearchParamInput!], $count: Int!, $offset: Int!) {
    record: getFhirLocation(id: $id) { ${FIELDS} }
    chain: searchFhirLocations(params: $chain, count: 1) {
      locations { ${TREE_FIELDS} }
      includedLocations { ${TREE_FIELDS} }
    }
    children: searchFhirLocations(params: $inside, count: $count, offset: $offset, sort: "name", total: ACCURATE) {
      total
      locations { ${TREE_FIELDS} }
    }
  }`,
  variables: {
    id: variables.id,
    chain: [{ name: "_id", value: variables.id }, { name: "_include:iterate", value: "Location:partof" }],
    inside: [{ name: "partof", value: `Location/${variables.id}` }],
    count: variables.count,
    offset: variables.offset,
  },
  schema: ContextDataSchema,
});
