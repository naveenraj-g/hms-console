import { z } from "zod";
import { CODEABLE_CONCEPT, CONTACT_POINT, IDENTIFIER, META, REFERENCE } from "@/modules/shared/server/fhir/fragments";
import {
  CodeableConceptNodeSchema,
  ContactPointNodeSchema,
  IdentifierNodeSchema,
  MetaNodeSchema,
  ReferenceNodeSchema,
} from "@/modules/shared/server/fhir/nodes";
import type { GraphQLOperation } from "@/modules/shared/server/graphql";

/** GraphQL documents for DeviceDefinition on the FHIR gateway (FHIR R4 element names). */
const DEVICE_NAME = "name type";
const UDI = "deviceIdentifier issuer jurisdiction";
const SPECIALIZATION = "systemType version";
const CAPABILITY = `type { ${CODEABLE_CONCEPT} } description { ${CODEABLE_CONCEPT} }`;

const LIST_FIELDS = `
  id
  meta { lastUpdated }
  deviceName { ${DEVICE_NAME} }
  type { ${CODEABLE_CONCEPT} }
  manufacturerString
  manufacturerReference { ${REFERENCE} }
  modelNumber
  capability { ${CAPABILITY} }
  identifier { ${IDENTIFIER} }
`;

const FIELDS = `
  id
  meta { ${META} }
  identifier { ${IDENTIFIER} }
  udiDeviceIdentifier { ${UDI} }
  manufacturerString
  manufacturerReference { ${REFERENCE} }
  deviceName { ${DEVICE_NAME} }
  modelNumber
  type { ${CODEABLE_CONCEPT} }
  specialization { ${SPECIALIZATION} }
  version
  safety { ${CODEABLE_CONCEPT} }
  owner { ${REFERENCE} }
  contact { ${CONTACT_POINT} }
  url
  onlineInformation
  note { text }
  capability { ${CAPABILITY} }
  parentDevice { ${REFERENCE} }
`;

export const DeviceDefinitionNodeSchema = z.object({
  id: z.string(),
  meta: MetaNodeSchema.nullish(),
  identifier: z.array(IdentifierNodeSchema).nullish(),
  udiDeviceIdentifier: z
    .array(
      z.object({
        deviceIdentifier: z.string().nullish(),
        issuer: z.string().nullish(),
        jurisdiction: z.string().nullish(),
      }),
    )
    .nullish(),
  manufacturerString: z.string().nullish(),
  manufacturerReference: ReferenceNodeSchema.nullish(),
  deviceName: z
    .array(
      z.object({
        name: z.string().nullish(),
        type: z.string().nullish(),
      }),
    )
    .nullish(),
  modelNumber: z.string().nullish(),
  type: CodeableConceptNodeSchema.nullish(),
  specialization: z
    .array(
      z.object({
        systemType: z.string().nullish(),
        version: z.string().nullish(),
      }),
    )
    .nullish(),
  version: z.array(z.string()).nullish(),
  safety: z.array(CodeableConceptNodeSchema).nullish(),
  owner: ReferenceNodeSchema.nullish(),
  contact: z.array(ContactPointNodeSchema).nullish(),
  url: z.string().nullish(),
  onlineInformation: z.string().nullish(),
  note: z.array(z.object({ text: z.string().nullish() })).nullish(),
  capability: z
    .array(
      z.object({
        type: CodeableConceptNodeSchema.nullish(),
        description: z.array(CodeableConceptNodeSchema).nullish(),
      }),
    )
    .nullish(),
  parentDevice: ReferenceNodeSchema.nullish(),
});
export type DeviceDefinitionNode = z.infer<typeof DeviceDefinitionNodeSchema>;

const SearchDataSchema = z.object({
  searchFhirDeviceDefinitions: z.object({
    total: z.number().nullish(),
    deviceDefinitions: z.array(DeviceDefinitionNodeSchema),
  }),
});
const GetDataSchema = z.object({ getFhirDeviceDefinition: DeviceDefinitionNodeSchema.nullable() });
const CreateDataSchema = z.object({ createFhirDeviceDefinition: DeviceDefinitionNodeSchema });
const UpdateDataSchema = z.object({ updateFhirDeviceDefinition: DeviceDefinitionNodeSchema });
const DeleteDataSchema = z.object({ deleteFhirDeviceDefinition: z.boolean() });

export const searchDeviceDefinitions = (variables: {
  params?: { name: string; value: string }[];
  count: number;
  offset: number;
  sort?: string;
}): GraphQLOperation<z.infer<typeof SearchDataSchema>> => ({
  name: "SearchDeviceDefinitions",
  query: `query SearchDeviceDefinitions($params: [FhirSearchParamInput!], $count: Int!, $offset: Int!, $sort: String) {
    searchFhirDeviceDefinitions(params: $params, count: $count, offset: $offset, sort: $sort, total: ACCURATE) {
      total
      deviceDefinitions { ${LIST_FIELDS} }
    }
  }`,
  variables,
  schema: SearchDataSchema,
});

export const getDeviceDefinition = (id: string): GraphQLOperation<z.infer<typeof GetDataSchema>> => ({
  name: "GetDeviceDefinition",
  query: `query GetDeviceDefinition($id: String!) { getFhirDeviceDefinition(id: $id) { ${FIELDS} } }`,
  variables: { id },
  schema: GetDataSchema,
});

export const createDeviceDefinition = (
  input: Record<string, unknown>,
): GraphQLOperation<z.infer<typeof CreateDataSchema>> => ({
  name: "CreateDeviceDefinition",
  query: `mutation CreateDeviceDefinition($input: FhirDeviceDefinitionInput!) { createFhirDeviceDefinition(input: $input) { ${FIELDS} } }`,
  variables: { input },
  schema: CreateDataSchema,
});

/** Merge-patch: an element sent as `null` is removed from the record, an element left out is kept. */
export const updateDeviceDefinition = (
  id: string,
  input: Record<string, unknown>,
): GraphQLOperation<z.infer<typeof UpdateDataSchema>> => ({
  name: "UpdateDeviceDefinition",
  query: `mutation UpdateDeviceDefinition($id: String!, $input: FhirDeviceDefinitionPatchInput!) { updateFhirDeviceDefinition(id: $id, input: $input) { ${FIELDS} } }`,
  variables: { id, input },
  schema: UpdateDataSchema,
});

export const deleteDeviceDefinition = (id: string): GraphQLOperation<z.infer<typeof DeleteDataSchema>> => ({
  name: "DeleteDeviceDefinition",
  query: `mutation DeleteDeviceDefinition($id: String!) { deleteFhirDeviceDefinition(id: $id) }`,
  variables: { id },
  schema: DeleteDataSchema,
});
