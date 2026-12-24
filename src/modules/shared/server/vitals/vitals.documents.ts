import { z } from "zod";
import { CODEABLE_CONCEPT, REFERENCE } from "@/modules/shared/server/fhir/fragments";
import { CodeableConceptNodeSchema, IdentifierNodeSchema, ReferenceNodeSchema } from "@/modules/shared/server/fhir/nodes";
import type { GraphQLOperation } from "@/modules/shared/server/graphql";
import { CATEGORY } from "./vitals.mapping";

type Param = { name: string; value: string };

// The gateway's decimal can arrive as a number or as text.
const Quantity = z.object({ value: z.union([z.number(), z.string()]).nullish(), unit: z.string().nullish() });

export const ObservationSchema = z.object({
  id: z.string(),
  status: z.string(),
  identifier: z.array(IdentifierNodeSchema).nullish(),
  category: z.array(CodeableConceptNodeSchema).nullish(),
  code: CodeableConceptNodeSchema.nullish(),
  subject: ReferenceNodeSchema.nullish(),
  encounter: ReferenceNodeSchema.nullish(),
  performer: z.array(ReferenceNodeSchema).nullish(),
  effectiveDateTime: z.string().nullish(),
  valueQuantity: Quantity.nullish(),
  valueString: z.string().nullish(),
  valueCodeableConcept: CodeableConceptNodeSchema.nullish(),
  component: z.array(z.object({ code: z.object({ text: z.string().nullish() }).nullish(), valueQuantity: Quantity.nullish() })).nullish(),
});

// Everything a vital-sign Observation holds, so the quick view can show it as FHIR.
export const OBSERVATION = `id status identifier { system value } category { ${CODEABLE_CONCEPT} } code { ${CODEABLE_CONCEPT} } subject { ${REFERENCE} } encounter { ${REFERENCE} } performer { ${REFERENCE} } effectiveDateTime valueQuantity { value unit } valueString valueCodeableConcept { ${CODEABLE_CONCEPT} } component { code { text } valueQuantity { value unit } }`;

export interface VitalObservations {
  searchFhirObservations: { observations: z.infer<typeof ObservationSchema>[] };
}

/** The visit's vital-sign Observations (a visit has a few dozen at most, so one page is enough). */
export const searchVitalObservations = (encounterId: string): GraphQLOperation<VitalObservations> => ({
  name: "SearchVitalObservations",
  query: `query SearchVitalObservations($params: [FhirSearchParamInput!]) {
    searchFhirObservations(params: $params, count: 100, offset: 0) { observations { ${OBSERVATION} } }
  }`,
  variables: {
    params: [
      { name: "encounter", value: `Encounter/${encounterId}` },
      { name: "category", value: CATEGORY },
    ] satisfies Param[],
  } as never,
  schema: z.object({ searchFhirObservations: z.object({ observations: z.array(ObservationSchema) }) }),
});

/** The patient's newest vital-sign Observations from any visit (the first reading is whole: a reading is at most about 16 of them). */
export const searchPatientVitals = (patientId: string): GraphQLOperation<VitalObservations> => ({
  name: "SearchPatientVitals",
  query: `query SearchPatientVitals($params: [FhirSearchParamInput!], $sort: String) {
    searchFhirObservations(params: $params, count: 60, offset: 0, sort: $sort) { observations { ${OBSERVATION} } }
  }`,
  variables: {
    params: [
      { name: "patient", value: `Patient/${patientId}` },
      { name: "category", value: CATEGORY },
    ] satisfies Param[],
    sort: "-date",
  } as never,
  schema: z.object({ searchFhirObservations: z.object({ observations: z.array(ObservationSchema) }) }),
});

export const createObservation = (input: Record<string, unknown>): GraphQLOperation<{ createFhirObservation: { id: string } }> => ({
  name: "CreateVitalObservation",
  query: `mutation CreateVitalObservation($input: FhirObservationInput!) { createFhirObservation(input: $input) { id } }`,
  variables: { input },
  schema: z.object({ createFhirObservation: z.object({ id: z.string() }) }),
});

/** Merge-patch: an element left out is kept, one sent as `null` is removed. */
export const updateObservation = (id: string, input: Record<string, unknown>): GraphQLOperation<{ updateFhirObservation: { id: string } }> => ({
  name: "UpdateVitalObservation",
  query: `mutation UpdateVitalObservation($id: String!, $input: FhirObservationPatchInput!) { updateFhirObservation(id: $id, input: $input) { id } }`,
  variables: { id, input },
  schema: z.object({ updateFhirObservation: z.object({ id: z.string() }) }),
});

/** The signed-in user's own Practitioner record (id and name), if their account is linked to one. */
export const findMyPractitionerId = (): GraphQLOperation<{ searchMyFhirPractitioners: { practitioners: { id: string; name?: unknown }[] } }> => ({
  name: "FindMyPractitionerId",
  query: `query FindMyPractitionerId { searchMyFhirPractitioners(count: 1, offset: 0) { practitioners { id name { text prefix given family } } } }`,
  variables: {},
  schema: z.object({ searchMyFhirPractitioners: z.object({ practitioners: z.array(z.object({ id: z.string(), name: z.unknown() })) }) }),
});

/** The active roles of one Practitioner (where and as what they work in this organisation). */
export const findPractitionerRoleIds = (practitionerId: string): GraphQLOperation<{ searchFhirPractitionerRoles: { practitionerRoles: { id: string }[] } }> => ({
  name: "FindPractitionerRoleIds",
  query: `query FindPractitionerRoleIds($params: [FhirSearchParamInput!]) { searchFhirPractitionerRoles(params: $params, count: 1) { practitionerRoles { id } } }`,
  variables: { params: [{ name: "practitioner", value: `Practitioner/${practitionerId}` }, { name: "active", value: "true" }] },
  schema: z.object({ searchFhirPractitionerRoles: z.object({ practitionerRoles: z.array(z.object({ id: z.string() })) }) }),
});
