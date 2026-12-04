import { z } from "zod";
import type { GraphQLOperation } from "@/modules/shared/server/graphql";
import type { SearchParam } from "@/modules/shared/server/fhir/resource-service";
import { userLinkDocuments } from "@/modules/shared/server/fhir/user-link";
import { PatientNodeSchema, FIELDS, LIST_FIELDS } from "./patient.nodes";

const SearchResultSchema = z.object({ total: z.number().nullish(), patients: z.array(PatientNodeSchema) });
const SearchDataSchema = z.object({ searchFhirPatients: SearchResultSchema });
const SearchMineDataSchema = z.object({ searchMyFhirPatients: SearchResultSchema });
const GetDataSchema = z.object({ getFhirPatient: PatientNodeSchema.nullable() });
const CreateDataSchema = z.object({ createFhirPatient: PatientNodeSchema });
const UpdateDataSchema = z.object({ updateFhirPatient: PatientNodeSchema });
const DeleteDataSchema = z.object({ deleteFhirPatient: z.boolean() });

/** FHIR search: parameters through `params`, `_sort`, paging. */
export const searchPatients = (variables: {
  params?: SearchParam[];
  count: number;
  offset: number;
  sort?: string;
}): GraphQLOperation<z.infer<typeof SearchDataSchema>> => ({
  name: "SearchPatients",
  query: `query SearchPatients($params: [FhirSearchParamInput!], $count: Int!, $offset: Int!, $sort: String) {
    searchFhirPatients(params: $params, count: $count, offset: $offset, sort: $sort, total: ACCURATE) {
      total
      patients { ${LIST_FIELDS} }
    }
  }`,
  variables,
  schema: SearchDataSchema,
});

/** The same search, limited to the patients linked to the calling user (`searchMyFhirPatients`, needs `patient:read`). */
export const searchMyPatients = (variables: {
  params?: SearchParam[];
  count: number;
  offset: number;
  sort?: string;
}): GraphQLOperation<z.infer<typeof SearchMineDataSchema>> => ({
  name: "SearchMyPatients",
  query: `query SearchMyPatients($params: [FhirSearchParamInput!], $count: Int!, $offset: Int!, $sort: String) {
    searchMyFhirPatients(params: $params, count: $count, offset: $offset, sort: $sort, total: ACCURATE) {
      total
      patients { ${LIST_FIELDS} }
    }
  }`,
  variables,
  schema: SearchMineDataSchema,
});

export const getPatient = (id: string): GraphQLOperation<z.infer<typeof GetDataSchema>> => ({
  name: "GetPatient",
  query: `query GetPatient($id: String!) { getFhirPatient(id: $id) { ${FIELDS} } }`,
  variables: { id },
  schema: GetDataSchema,
});

export const createPatient = (input: Record<string, unknown>): GraphQLOperation<z.infer<typeof CreateDataSchema>> => ({
  name: "CreatePatient",
  query: `mutation CreatePatient($input: FhirPatientInput!) { createFhirPatient(input: $input) { ${FIELDS} } }`,
  variables: { input },
  schema: CreateDataSchema,
});

const CreateMineDataSchema = z.object({ createFhirPatient: PatientNodeSchema });

/**
 * Self-registration: creates the patient AND links it to the calling user (`linkMe: true`). Needs only
 * `patient:create`, and the gateway refuses it when that user is already linked to a patient in the organisation.
 */
export const createMyPatient = (input: Record<string, unknown>): GraphQLOperation<z.infer<typeof CreateMineDataSchema>> => ({
  name: "CreateMyPatient",
  query: `mutation CreateMyPatient($input: FhirPatientInput!) { createFhirPatient(input: $input, linkMe: true) { ${FIELDS} } }`,
  variables: { input },
  schema: CreateMineDataSchema,
});

/** Get, link and unlink of the IAM user behind a patient (`patient:read`, `patient:link`). */
export const patientUserLink = userLinkDocuments("Patient");

/** Merge-patch: an element sent as `null` is removed from the record, an element left out is kept. */
export const updatePatient = (id: string, input: Record<string, unknown>): GraphQLOperation<z.infer<typeof UpdateDataSchema>> => ({
  name: "UpdatePatient",
  query: `mutation UpdatePatient($id: String!, $input: FhirPatientPatchInput!) { updateFhirPatient(id: $id, input: $input) { ${FIELDS} } }`,
  variables: { id, input },
  schema: UpdateDataSchema,
});

export const deletePatient = (id: string): GraphQLOperation<z.infer<typeof DeleteDataSchema>> => ({
  name: "DeletePatient",
  query: `mutation DeletePatient($id: String!) { deleteFhirPatient(id: $id) }`,
  variables: { id },
  schema: DeleteDataSchema,
});
