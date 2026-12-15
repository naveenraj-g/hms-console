import { z } from "zod";
import type { GraphQLOperation } from "@/modules/shared/server/graphql";

const CreateDataSchema = z.object({ createFhirServiceRequest: z.object({ id: z.string() }) });
const DocumentDataSchema = z.object({ getFhirDocumentReference: z.object({ id: z.string(), subject: z.object({ reference: z.string().nullish() }).nullish() }) });

/** `contained` (the referring doctor) goes through as plain JSON: the gateway keeps it as it is. */
export const createServiceRequest = (input: Record<string, unknown>): GraphQLOperation<z.infer<typeof CreateDataSchema>> => ({
  name: "CreateServiceRequest",
  query: `mutation CreateServiceRequest($input: FhirServiceRequestInput!) { createFhirServiceRequest(input: $input) { id } }`,
  variables: { input },
  schema: CreateDataSchema,
});

export const getDocumentSubject = (id: string): GraphQLOperation<z.infer<typeof DocumentDataSchema>> => ({
  name: "GetDocumentSubject",
  query: `query GetDocumentSubject($id: String!) { getFhirDocumentReference(id: $id) { id subject { reference } } }`,
  variables: { id },
  schema: DocumentDataSchema,
});
