import { z } from "zod";
import { ObservationSchema, OBSERVATION } from "@/modules/shared/server/vitals/vitals.documents";
import type { GraphQLOperation } from "@/modules/shared/server/graphql";

type Param = { name: string; value: string };

export const PAGE = 100;
type Found = { searchFhirObservations: { observations: z.infer<typeof ObservationSchema>[] } };
const FoundSchema = z.object({ searchFhirObservations: z.object({ observations: z.array(ObservationSchema) }) });

const search = (name: string, params: Param[], offset: number): GraphQLOperation<Found> => ({
  name,
  query: `query ${name}($params: [FhirSearchParamInput!]) {
    searchFhirObservations(params: $params, count: ${PAGE}, offset: ${offset}, sort: "-date") { observations { ${OBSERVATION} } }
  }`,
  variables: { params } as never,
  schema: FoundSchema,
});

/** One page of a stay's Observations whose time lies in [from, to). The caller keeps only the ones that are the nurse's rounds. */
export const searchStayObservations = (stayId: string, from: string, to: string, offset: number) =>
  search("SearchStayChart", [{ name: "encounter", value: `Encounter/${stayId}` }, { name: "date", value: `ge${from}` }, { name: "date", value: `lt${to}` }], offset);

/** One page of the Observations of several stays since `from` (newest first), to find when each was last seen to. */
export const searchRecentRounds = (stayIds: string[], from: string, offset: number) =>
  search("SearchRecentRounds", [{ name: "encounter", value: stayIds.map((id) => `Encounter/${id}`).join(",") }, { name: "date", value: `ge${from}` }], offset);
