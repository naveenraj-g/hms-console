import { z } from "zod";
import type { GraphQLOperation } from "@/modules/shared/server/graphql";
import type { SearchParam } from "@/modules/shared/server/fhir/resource-service";
import { ScheduleNodeSchema, FIELDS, LIST_FIELDS } from "./schedule.nodes";

const SearchDataSchema = z.object({
  searchFhirSchedules: z.object({ total: z.number().nullish(), schedules: z.array(ScheduleNodeSchema) }),
});
const GetDataSchema = z.object({ getFhirSchedule: ScheduleNodeSchema.nullable() });
const CreateDataSchema = z.object({ createFhirSchedule: ScheduleNodeSchema });
const UpdateDataSchema = z.object({ updateFhirSchedule: ScheduleNodeSchema });
const DeleteDataSchema = z.object({ deleteFhirSchedule: z.boolean() });

/** FHIR search: parameters through `params`, `_sort`, paging. */
export const searchSchedules = (variables: {
  params?: SearchParam[];
  count: number;
  offset: number;
  sort?: string;
}): GraphQLOperation<z.infer<typeof SearchDataSchema>> => ({
  name: "SearchSchedules",
  query: `query SearchSchedules($params: [FhirSearchParamInput!], $count: Int!, $offset: Int!, $sort: String) {
    searchFhirSchedules(params: $params, count: $count, offset: $offset, sort: $sort, total: ACCURATE) {
      total
      schedules { ${LIST_FIELDS} }
    }
  }`,
  variables,
  schema: SearchDataSchema,
});

export const getSchedule = (id: string): GraphQLOperation<z.infer<typeof GetDataSchema>> => ({
  name: "GetSchedule",
  query: `query GetSchedule($id: String!) { getFhirSchedule(id: $id) { ${FIELDS} } }`,
  variables: { id },
  schema: GetDataSchema,
});

export const createSchedule = (input: Record<string, unknown>): GraphQLOperation<z.infer<typeof CreateDataSchema>> => ({
  name: "CreateSchedule",
  query: `mutation CreateSchedule($input: FhirScheduleInput!) { createFhirSchedule(input: $input) { ${FIELDS} } }`,
  variables: { input },
  schema: CreateDataSchema,
});

/** Merge-patch: an element sent as `null` is removed from the record, an element left out is kept. */
export const updateSchedule = (id: string, input: Record<string, unknown>): GraphQLOperation<z.infer<typeof UpdateDataSchema>> => ({
  name: "UpdateSchedule",
  query: `mutation UpdateSchedule($id: String!, $input: FhirSchedulePatchInput!) { updateFhirSchedule(id: $id, input: $input) { ${FIELDS} } }`,
  variables: { id, input },
  schema: UpdateDataSchema,
});

export const deleteSchedule = (id: string): GraphQLOperation<z.infer<typeof DeleteDataSchema>> => ({
  name: "DeleteSchedule",
  query: `mutation DeleteSchedule($id: String!) { deleteFhirSchedule(id: $id) }`,
  variables: { id },
  schema: DeleteDataSchema,
});
