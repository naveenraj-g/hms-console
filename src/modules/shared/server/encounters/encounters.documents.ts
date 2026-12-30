import { z } from "zod";
import { REFERENCE } from "@/modules/shared/server/fhir/fragments";
import { ReferenceNodeSchema } from "@/modules/shared/server/fhir/nodes";
import type { GraphQLOperation } from "@/modules/shared/server/graphql";

type Param = { name: string; value: string };

const EncounterSchema = z.object({ id: z.string(), status: z.string(), period: z.object({ start: z.string().nullish(), end: z.string().nullish() }).nullish() });
export type EncounterNode = z.infer<typeof EncounterSchema>;
const ENCOUNTER = "id status period { start end }";

/** The appointment's encounter(s): a visit has one Encounter, found by its appointment. */
export const searchEncounters = (appointmentId: string): GraphQLOperation<{ searchFhirEncounters: { encounters: EncounterNode[] } }> => ({
  name: "SearchVisitEncounters",
  query: `query SearchVisitEncounters($params: [FhirSearchParamInput!]) {
    searchFhirEncounters(params: $params, count: 20, offset: 0) { encounters { ${ENCOUNTER} } }
  }`,
  variables: { params: [{ name: "appointment", value: `Appointment/${appointmentId}` }] satisfies Param[] } as never,
  schema: z.object({ searchFhirEncounters: z.object({ encounters: z.array(EncounterSchema) }) }),
});

const AppointmentSchema = z.object({
  id: z.string(),
  status: z.string(),
  participant: z.array(z.object({ actor: ReferenceNodeSchema.nullish() })).nullish(),
});
export type VisitAppointmentNode = z.infer<typeof AppointmentSchema>;

export const getVisitAppointment = (id: string): GraphQLOperation<{ getFhirAppointment: VisitAppointmentNode }> => ({
  name: "GetVisitAppointment",
  query: `query GetVisitAppointment($id: String!) { getFhirAppointment(id: $id) { id status participant { actor { ${REFERENCE} } } } }`,
  variables: { id },
  schema: z.object({ getFhirAppointment: AppointmentSchema }),
});

/** Merge-patch of the visit's Encounter (finish it). */
export const updateVisitEncounter = (id: string, input: Record<string, unknown>): GraphQLOperation<{ updateFhirEncounter: { id: string } }> => ({
  name: "UpdateVisitEncounter",
  query: `mutation UpdateVisitEncounter($id: String!, $input: FhirEncounterPatchInput!) { updateFhirEncounter(id: $id, input: $input) { id } }`,
  variables: { id, input },
  schema: z.object({ updateFhirEncounter: z.object({ id: z.string() }) }),
});

/** Merge-patch of the visit's Appointment (fulfilled, with its end). */
export const updateVisitAppointment = (id: string, input: Record<string, unknown>): GraphQLOperation<{ updateFhirAppointment: { id: string } }> => ({
  name: "UpdateVisitAppointment",
  query: `mutation UpdateVisitAppointment($id: String!, $input: FhirAppointmentPatchInput!) { updateFhirAppointment(id: $id, input: $input) { id } }`,
  variables: { id, input },
  schema: z.object({ updateFhirAppointment: z.object({ id: z.string() }) }),
});

export const createEncounter = (input: Record<string, unknown>): GraphQLOperation<{ createFhirEncounter: EncounterNode }> => ({
  name: "CreateVisitEncounter",
  query: `mutation CreateVisitEncounter($input: FhirEncounterInput!) { createFhirEncounter(input: $input) { ${ENCOUNTER} } }`,
  variables: { input },
  schema: z.object({ createFhirEncounter: EncounterSchema }),
});
