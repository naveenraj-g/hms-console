import { z } from "zod";
import type { GraphQLOperation } from "@/modules/shared/server/graphql";

const CreateDataSchema = z.object({ createFhirCommunication: z.object({ id: z.string() }) });

export const createCommunication = (input: Record<string, unknown>): GraphQLOperation<z.infer<typeof CreateDataSchema>> => ({
  name: "CreateCommunication",
  query: `mutation CreateCommunication($input: FhirCommunicationInput!) { createFhirCommunication(input: $input) { id } }`,
  variables: { input },
  schema: CreateDataSchema,
});

const PatientDataSchema = z.object({
  getFhirPatient: z.object({
    name: z.array(z.object({ text: z.string().nullish(), family: z.string().nullish(), given: z.array(z.string()).nullish() })).nullish(),
    telecom: z.array(z.object({ system: z.string().nullish(), value: z.string().nullish(), use: z.string().nullish() })).nullish(),
  }),
});

/** Only what a greeting and the choice of channel need. */
export const getPatientContact = (id: string): GraphQLOperation<z.infer<typeof PatientDataSchema>> => ({
  name: "GetPatientContact",
  query: `query GetPatientContact($id: String!) { getFhirPatient(id: $id) { name { text family given } telecom { system value use } } }`,
  variables: { id },
  schema: PatientDataSchema,
});
