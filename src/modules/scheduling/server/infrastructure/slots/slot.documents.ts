import { z } from "zod";
import type { GraphQLOperation } from "@/modules/shared/server/graphql";
import type { SearchParam } from "@/modules/shared/server/fhir/resource-service";
import { SlotNodeSchema, FIELDS, LIST_FIELDS } from "./slot.nodes";

const SearchDataSchema = z.object({
  searchFhirSlots: z.object({ total: z.number().nullish(), slots: z.array(SlotNodeSchema) }),
});
const GetDataSchema = z.object({ getFhirSlot: SlotNodeSchema.nullable() });
const CreateDataSchema = z.object({ createFhirSlot: SlotNodeSchema });
const UpdateDataSchema = z.object({ updateFhirSlot: SlotNodeSchema });
const DeleteDataSchema = z.object({ deleteFhirSlot: z.boolean() });

/** FHIR search: parameters through `params`, `_sort`, paging. */
export const searchSlots = (variables: {
  params?: SearchParam[];
  count: number;
  offset: number;
  sort?: string;
}): GraphQLOperation<z.infer<typeof SearchDataSchema>> => ({
  name: "SearchSlots",
  query: `query SearchSlots($params: [FhirSearchParamInput!], $count: Int!, $offset: Int!, $sort: String) {
    searchFhirSlots(params: $params, count: $count, offset: $offset, sort: $sort, total: ACCURATE) {
      total
      slots { ${LIST_FIELDS} }
    }
  }`,
  variables,
  schema: SearchDataSchema,
});

export const getSlot = (id: string): GraphQLOperation<z.infer<typeof GetDataSchema>> => ({
  name: "GetSlot",
  query: `query GetSlot($id: String!) { getFhirSlot(id: $id) { ${FIELDS} } }`,
  variables: { id },
  schema: GetDataSchema,
});

export const createSlot = (input: Record<string, unknown>): GraphQLOperation<z.infer<typeof CreateDataSchema>> => ({
  name: "CreateSlot",
  query: `mutation CreateSlot($input: FhirSlotInput!) { createFhirSlot(input: $input) { ${FIELDS} } }`,
  variables: { input },
  schema: CreateDataSchema,
});

/** Merge-patch: an element sent as `null` is removed from the record, an element left out is kept. */
export const updateSlot = (id: string, input: Record<string, unknown>): GraphQLOperation<z.infer<typeof UpdateDataSchema>> => ({
  name: "UpdateSlot",
  query: `mutation UpdateSlot($id: String!, $input: FhirSlotPatchInput!) { updateFhirSlot(id: $id, input: $input) { ${FIELDS} } }`,
  variables: { id, input },
  schema: UpdateDataSchema,
});

export const deleteSlot = (id: string): GraphQLOperation<z.infer<typeof DeleteDataSchema>> => ({
  name: "DeleteSlot",
  query: `mutation DeleteSlot($id: String!) { deleteFhirSlot(id: $id) }`,
  variables: { id },
  schema: DeleteDataSchema,
});
