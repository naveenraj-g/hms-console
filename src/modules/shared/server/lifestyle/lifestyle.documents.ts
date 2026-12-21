import { z } from "zod";
import type { GraphQLOperation } from "@/modules/shared/server/graphql";
import { OBSERVATION, ObservationSchema } from "@/modules/shared/server/vitals/vitals.documents";
import { LIFESTYLE_CATEGORY } from "./lifestyle.mapping";

type Param = { name: string; value: string };

export interface LifestyleObservations {
  searchFhirObservations: { observations: z.infer<typeof ObservationSchema>[] };
}

const schema = z.object({ searchFhirObservations: z.object({ observations: z.array(ObservationSchema) }) });

/** The visit's lifestyle Observations (category social-history; a visit has a dozen at most per entry, so one page is enough). */
export const searchLifestyleObservations = (encounterId: string): GraphQLOperation<LifestyleObservations> => ({
  name: "SearchLifestyleObservations",
  query: `query SearchLifestyleObservations($params: [FhirSearchParamInput!]) {
    searchFhirObservations(params: $params, count: 100, offset: 0) { observations { ${OBSERVATION} } }
  }`,
  variables: {
    params: [
      { name: "encounter", value: `Encounter/${encounterId}` },
      { name: "category", value: LIFESTYLE_CATEGORY },
    ] satisfies Param[],
  } as never,
  schema,
});

/** The patient's newest lifestyle Observations from any visit (to pre-fill the next entry). */
export const searchPatientLifestyle = (patientId: string): GraphQLOperation<LifestyleObservations> => ({
  name: "SearchPatientLifestyle",
  query: `query SearchPatientLifestyle($params: [FhirSearchParamInput!], $sort: String) {
    searchFhirObservations(params: $params, count: 60, offset: 0, sort: $sort) { observations { ${OBSERVATION} } }
  }`,
  variables: {
    params: [
      { name: "patient", value: `Patient/${patientId}` },
      { name: "category", value: LIFESTYLE_CATEGORY },
    ] satisfies Param[],
    sort: "-date",
  } as never,
  schema,
});
