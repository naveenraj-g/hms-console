import { z } from "zod";
import { CODEABLE_CONCEPT, REFERENCE } from "@/modules/shared/server/fhir/fragments";
import { CodeableConceptNodeSchema, ReferenceNodeSchema } from "@/modules/shared/server/fhir/nodes";
import type { GraphQLOperation } from "@/modules/shared/server/graphql";

const PractitionersSchema = z.object({
  searchMyFhirPractitioners: z.object({
    practitioners: z.array(z.object({ id: z.string(), name: z.unknown() })),
  }),
});

export const findMyPractitioner = (): GraphQLOperation<z.infer<typeof PractitionersSchema>> => ({
  name: "FindMyPractitioner",
  query: `query FindMyPractitioner {
    searchMyFhirPractitioners(count: 1, offset: 0) {
      practitioners { id name { text prefix given family } }
    }
  }`,
  variables: {},
  schema: PractitionersSchema,
});

const AppointmentNodeSchema = z.object({
  id: z.string(),
  status: z.string(),
  start: z.string().nullish(),
  created: z.string().nullish(),
  appointmentType: CodeableConceptNodeSchema.nullish(),
  reasonCode: z.array(CodeableConceptNodeSchema).nullish(),
  participant: z.array(z.object({ actor: ReferenceNodeSchema.nullish() })).nullish(),
});
export type AppointmentNode = z.infer<typeof AppointmentNodeSchema>;

const PageSchema = z.object({
  appointments: z.array(AppointmentNodeSchema),
  /** The patients the appointments name, as raw FHIR JSON. */
  included: z.array(z.record(z.string(), z.unknown())).nullish(),
});
export type AppointmentPage = z.infer<typeof PageSchema>;

const SELECTION = `{
  appointments {
    id status start created
    appointmentType { ${CODEABLE_CONCEPT} }
    reasonCode { ${CODEABLE_CONCEPT} }
    participant { actor { ${REFERENCE} } }
  }
  included
}`;

type Param = { name: string; value: string };
const INCLUDE = ["Appointment:patient"];

const VisitsSchema = z.object({ coming: PageSchema, past: PageSchema });

/** Both halves of the list in one request: each has its own sort, so the newest past visits are the ones read. */
export const searchDoctorVisits = (coming: Param[], past: Param[]): GraphQLOperation<z.infer<typeof VisitsSchema>> => ({
  name: "SearchDoctorVisits",
  query: `query SearchDoctorVisits($coming: [FhirSearchParamInput!], $past: [FhirSearchParamInput!], $include: [String!]) {
    coming: searchFhirAppointments(params: $coming, count: 100, offset: 0, sort: "date", include: $include) ${SELECTION}
    past: searchFhirAppointments(params: $past, count: 100, offset: 0, sort: "-date", include: $include) ${SELECTION}
  }`,
  variables: { coming, past, include: INCLUDE } as never,
  schema: VisitsSchema,
});

const OneSchema = z.object({ searchFhirAppointments: PageSchema });

export const searchDoctorVisit = (params: Param[]): GraphQLOperation<z.infer<typeof OneSchema>> => ({
  name: "SearchDoctorVisit",
  query: `query SearchDoctorVisit($params: [FhirSearchParamInput!], $include: [String!]) {
    searchFhirAppointments(params: $params, count: 1, offset: 0, include: $include) ${SELECTION}
  }`,
  variables: { params, include: INCLUDE } as never,
  schema: OneSchema,
});
