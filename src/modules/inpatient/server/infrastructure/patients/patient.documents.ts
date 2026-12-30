import { z } from "zod";
import { HUMAN_NAME, IDENTIFIER } from "@/modules/shared/server/fhir/fragments";
import type { GraphQLOperation } from "@/modules/shared/server/graphql";
import type { SearchParam } from "@/modules/shared/server/fhir/resource-service";

/** Only what the list shows. The name and identifiers stay raw FHIR JSON for the shared helpers (`humanName`, `patientIdentifier`). */
const NodeSchema = z.object({
  id: z.string(),
  gender: z.string().nullish(),
  birthDate: z.string().nullish(),
  name: z.array(z.unknown()).nullish(),
  identifier: z.array(z.unknown()).nullish(),
});
export type PatientNode = z.infer<typeof NodeSchema>;

const FIELDS = `id gender birthDate name { ${HUMAN_NAME} } identifier { ${IDENTIFIER} }`;

const SearchSchema = z.object({ searchFhirPatients: z.object({ total: z.number().nullish(), patients: z.array(NodeSchema) }) });

export const searchPatients = (variables: { params: SearchParam[]; count: number; offset: number; sort?: string }): GraphQLOperation<z.infer<typeof SearchSchema>> => ({
  name: "SearchInpatientPatients",
  query: `query SearchInpatientPatients($params: [FhirSearchParamInput!], $count: Int!, $offset: Int!, $sort: String) {
    searchFhirPatients(params: $params, count: $count, offset: $offset, sort: $sort, total: ACCURATE) { total patients { ${FIELDS} } }
  }`,
  variables: variables as never,
  schema: SearchSchema,
});

const GetSchema = z.object({ getFhirPatient: NodeSchema.nullable() });

export const getPatient = (id: string): GraphQLOperation<z.infer<typeof GetSchema>> => ({
  name: "GetInpatientPatient",
  query: `query GetInpatientPatient($id: String!) { getFhirPatient(id: $id) { ${FIELDS} } }`,
  variables: { id },
  schema: GetSchema,
});
