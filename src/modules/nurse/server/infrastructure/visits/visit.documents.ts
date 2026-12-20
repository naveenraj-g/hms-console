import { z } from "zod";
import { CODEABLE_CONCEPT, REFERENCE } from "@/modules/shared/server/fhir/fragments";
import { CodeableConceptNodeSchema, ReferenceNodeSchema } from "@/modules/shared/server/fhir/nodes";
import type { GraphQLOperation } from "@/modules/shared/server/graphql";

const AppointmentNodeSchema = z.object({
  id: z.string(),
  status: z.string(),
  start: z.string().nullish(),
  created: z.string().nullish(),
  reasonCode: z.array(CodeableConceptNodeSchema).nullish(),
  participant: z.array(z.object({ actor: ReferenceNodeSchema.nullish() })).nullish(),
});
export type AppointmentNode = z.infer<typeof AppointmentNodeSchema>;

const PageSchema = z.object({
  appointments: z.array(AppointmentNodeSchema),
  /** The patients and doctors the appointments name, as raw FHIR JSON. */
  included: z.array(z.record(z.string(), z.unknown())).nullish(),
});
export type AppointmentPage = z.infer<typeof PageSchema>;

const SELECTION = `{
  appointments {
    id status start created
    reasonCode { ${CODEABLE_CONCEPT} }
    participant { actor { ${REFERENCE} } }
  }
  included
}`;

type Param = { name: string; value: string };
const INCLUDE = ["Appointment:patient", "Appointment:practitioner"];

const ListSchema = z.object({ searchFhirAppointments: PageSchema });

/** The clinic's appointments from a date on, soonest first (a walk-in's start is the moment it was booked). */
export const searchClinicVisits = (params: Param[]): GraphQLOperation<z.infer<typeof ListSchema>> => ({
  name: "SearchNurseVisits",
  query: `query SearchNurseVisits($params: [FhirSearchParamInput!], $include: [String!]) {
    searchFhirAppointments(params: $params, count: 100, offset: 0, sort: "date", include: $include) ${SELECTION}
  }`,
  variables: { params, include: INCLUDE } as never,
  schema: ListSchema,
});

export const searchClinicVisit = (params: Param[]): GraphQLOperation<z.infer<typeof ListSchema>> => ({
  name: "SearchNurseVisit",
  query: `query SearchNurseVisit($params: [FhirSearchParamInput!], $include: [String!]) {
    searchFhirAppointments(params: $params, count: 1, offset: 0, include: $include) ${SELECTION}
  }`,
  variables: { params, include: INCLUDE } as never,
  schema: ListSchema,
});
