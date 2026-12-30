import { z } from "zod";
import { CODEABLE_CONCEPT, PERIOD, REFERENCE } from "@/modules/shared/server/fhir/fragments";
import { CodeableConceptNodeSchema, PeriodNodeSchema, ReferenceNodeSchema } from "@/modules/shared/server/fhir/nodes";
import type { GraphQLOperation } from "@/modules/shared/server/graphql";

type Param = { name: string; value: string };

/** What an inpatient stay needs of its Encounter. The patient's name comes from the included Patient, not from here. */
const ENCOUNTER = `
  id status
  class { system code display }
  period { ${PERIOD} }
  subject { ${REFERENCE} }
  partOf { ${REFERENCE} }
  location { location { ${REFERENCE} } status period { ${PERIOD} } }
  reasonCode { ${CODEABLE_CONCEPT} }
  participant { individual { ${REFERENCE} } }
  statusHistory { status period { ${PERIOD} } }
`;

export const StayEncounterSchema = z.object({
  id: z.string(),
  status: z.string(),
  class: z.object({ system: z.string().nullish(), code: z.string().nullish(), display: z.string().nullish() }).nullish(),
  period: PeriodNodeSchema.nullish(),
  subject: ReferenceNodeSchema.nullish(),
  partOf: ReferenceNodeSchema.nullish(),
  location: z.array(z.object({ location: ReferenceNodeSchema.nullish(), status: z.string().nullish(), period: PeriodNodeSchema.nullish() })).nullish(),
  reasonCode: z.array(CodeableConceptNodeSchema).nullish(),
  participant: z.array(z.object({ individual: ReferenceNodeSchema.nullish() })).nullish(),
  statusHistory: z.array(z.object({ status: z.string(), period: PeriodNodeSchema.nullish() })).nullish(),
});
export type StayEncounterNode = z.infer<typeof StayEncounterSchema>;

const SearchSchema = z.object({
  searchFhirEncounters: z.object({
    total: z.number().nullish(),
    encounters: z.array(StayEncounterSchema),
    /** The patients the encounters name, as raw FHIR JSON. */
    included: z.array(z.record(z.string(), z.unknown())).nullish(),
  }),
});

/** Inpatient encounters (class IMP) matching the search, newest first, with their patients. */
export const searchStayEncounters = (params: Param[], count = 100): GraphQLOperation<z.infer<typeof SearchSchema>> => ({
  name: "SearchStayEncounters",
  query: `query SearchStayEncounters($params: [FhirSearchParamInput!], $include: [String!]) {
    searchFhirEncounters(params: $params, count: ${count}, offset: 0, sort: "-date", include: $include) {
      encounters { ${ENCOUNTER} }
      included
    }
  }`,
  variables: { params: [{ name: "class", value: "IMP" }, ...params], include: ["Encounter:patient"] } as never,
  schema: SearchSchema,
});

const GetSchema = z.object({ getFhirEncounter: StayEncounterSchema.nullable() });

export const getStayEncounter = (id: string): GraphQLOperation<z.infer<typeof GetSchema>> => ({
  name: "GetStayEncounter",
  query: `query GetStayEncounter($id: String!) { getFhirEncounter(id: $id) { ${ENCOUNTER} } }`,
  variables: { id },
  schema: GetSchema,
});

export const createStayEncounter = (input: Record<string, unknown>): GraphQLOperation<{ createFhirEncounter: { id: string } }> => ({
  name: "CreateStayEncounter",
  query: `mutation CreateStayEncounter($input: FhirEncounterInput!) { createFhirEncounter(input: $input) { id } }`,
  variables: { input },
  schema: z.object({ createFhirEncounter: z.object({ id: z.string() }) }),
});

/** Merge-patch: an element sent as `null` is removed, a list is replaced whole, an element left out is kept. */
export const updateStayEncounter = (id: string, input: Record<string, unknown>): GraphQLOperation<{ updateFhirEncounter: { id: string } }> => ({
  name: "UpdateStayEncounter",
  query: `mutation UpdateStayEncounter($id: String!, $input: FhirEncounterPatchInput!) { updateFhirEncounter(id: $id, input: $input) { id } }`,
  variables: { id, input },
  schema: z.object({ updateFhirEncounter: z.object({ id: z.string() }) }),
});

/** What the pickers and the bed board need of a Location. */
const LOCATION = `id status name physicalType { coding { system code display } text } operationalStatus { code } partOf { reference }`;

export const StayLocationSchema = z.object({
  id: z.string(),
  status: z.string().nullish(),
  name: z.string().nullish(),
  physicalType: z.object({ coding: z.array(z.object({ system: z.string().nullish(), code: z.string().nullish(), display: z.string().nullish() })).nullish(), text: z.string().nullish() }).nullish(),
  operationalStatus: z.object({ code: z.string().nullish() }).nullish(),
  partOf: z.object({ reference: z.string().nullish() }).nullish(),
});
export type StayLocationNode = z.infer<typeof StayLocationSchema>;

const LocationsSchema = z.object({ searchFhirLocations: z.object({ total: z.number().nullish(), locations: z.array(StayLocationSchema) }) });

/** One page of the active locations by name (the whole list is read page by page, see `readStayPlaces`). */
export const searchStayLocations = (offset: number, count: number): GraphQLOperation<z.infer<typeof LocationsSchema>> => ({
  name: "SearchStayLocations",
  query: `query SearchStayLocations($count: Int!, $offset: Int!) {
    searchFhirLocations(status: "active", count: $count, offset: $offset, sort: "name", total: ACCURATE) { total locations { ${LOCATION} } }
  }`,
  variables: { count, offset },
  schema: LocationsSchema,
});

export const getStayLocation = (id: string): GraphQLOperation<{ getFhirLocation: StayLocationNode | null }> => ({
  name: "GetStayLocation",
  query: `query GetStayLocation($id: String!) { getFhirLocation(id: $id) { ${LOCATION} } }`,
  variables: { id },
  schema: z.object({ getFhirLocation: StayLocationSchema.nullable() }),
});

export const updateStayLocation = (id: string, input: Record<string, unknown>): GraphQLOperation<{ updateFhirLocation: { id: string } }> => ({
  name: "UpdateStayLocation",
  query: `mutation UpdateStayLocation($id: String!, $input: FhirLocationPatchInput!) { updateFhirLocation(id: $id, input: $input) { id } }`,
  variables: { id, input },
  schema: z.object({ updateFhirLocation: z.object({ id: z.string() }) }),
});
