import { z } from "zod";
import { CODEABLE_CONCEPT, REFERENCE } from "@/modules/shared/server/fhir/fragments";
import { CodeableConceptNodeSchema, ReferenceNodeSchema } from "@/modules/shared/server/fhir/nodes";
import type { GraphQLOperation } from "@/modules/shared/server/graphql";

type Param = { name: string; value: string };

const RequestNodeSchema = z.object({
  id: z.string(),
  status: z.string(),
  priority: z.string().nullish(),
  category: z.array(CodeableConceptNodeSchema).nullish(),
  code: CodeableConceptNodeSchema.nullish(),
  subject: ReferenceNodeSchema.nullish(),
  requester: ReferenceNodeSchema.nullish(),
  authoredOn: z.string().nullish(),
  reasonCode: z.array(CodeableConceptNodeSchema).nullish(),
  patientInstruction: z.string().nullish(),
  note: z.array(z.object({ text: z.string().nullish() })).nullish(),
});
export type RequestNode = z.infer<typeof RequestNodeSchema>;

const RequestPageSchema = z.object({
  serviceRequests: z.array(RequestNodeSchema),
  /** The patients and doctors the requests name, as raw FHIR JSON. */
  included: z.array(z.record(z.string(), z.unknown())).nullish(),
});
export type RequestPage = z.infer<typeof RequestPageSchema>;

const REQUEST = `{
  serviceRequests {
    id status priority
    category { ${CODEABLE_CONCEPT} }
    code { ${CODEABLE_CONCEPT} }
    subject { ${REFERENCE} }
    requester { ${REFERENCE} }
    authoredOn
    reasonCode { ${CODEABLE_CONCEPT} }
    patientInstruction
    note { text }
  }
  included
}`;
const INCLUDE = ["ServiceRequest:patient", "ServiceRequest:requester"];
const ListSchema = z.object({ searchFhirServiceRequests: RequestPageSchema });

/** The newest orders (one page of 100); the caller says which statuses. Category is filtered in the use case: it is free text on older orders. */
export const searchRequests = (params: Param[], count: number): GraphQLOperation<z.infer<typeof ListSchema>> => ({
  name: "SearchLabRequests",
  query: `query SearchLabRequests($params: [FhirSearchParamInput!], $include: [String!], $count: Int!) {
    searchFhirServiceRequests(params: $params, count: $count, offset: 0, sort: "-authored", include: $include) ${REQUEST}
  }`,
  variables: { params, include: INCLUDE, count } as never,
  schema: ListSchema,
});

const TaskNodeSchema = z.object({
  id: z.string(),
  status: z.string(),
  focus: ReferenceNodeSchema.nullish(),
  owner: ReferenceNodeSchema.nullish(),
  statusReason: CodeableConceptNodeSchema.nullish(),
  authoredOn: z.string().nullish(),
});
export type TaskNode = z.infer<typeof TaskNodeSchema>;
const TaskListSchema = z.object({ searchFhirTasks: z.object({ tasks: z.array(TaskNodeSchema) }) });

/** The laboratory's Tasks about the given orders (`focus` is the order). */
export const searchTasksFor = (requestIds: string[]): GraphQLOperation<z.infer<typeof TaskListSchema>> => ({
  name: "SearchLabTasks",
  query: `query SearchLabTasks($params: [FhirSearchParamInput!]) {
    searchFhirTasks(params: $params, count: 100, offset: 0) {
      tasks { id status focus { ${REFERENCE} } owner { ${REFERENCE} } statusReason { ${CODEABLE_CONCEPT} } authoredOn }
    }
  }`,
  variables: { params: [{ name: "focus", value: requestIds.map((id) => `ServiceRequest/${id}`).join(",") }] satisfies Param[] } as never,
  schema: TaskListSchema,
});

export const createTask = (input: Record<string, unknown>): GraphQLOperation<{ createFhirTask: { id: string } }> => ({
  name: "CreateLabTask",
  query: `mutation CreateLabTask($input: FhirTaskInput!) { createFhirTask(input: $input) { id } }`,
  variables: { input },
  schema: z.object({ createFhirTask: z.object({ id: z.string() }) }),
});

// -- Payment (the billing desk's ChargeItems and Invoices) ---------------------------------------------------------

const PaymentHit = z.object({
  chargeItems: z.array(z.object({ id: z.string(), status: z.string(), identifier: z.array(z.object({ system: z.string().nullish(), value: z.string().nullish() })).nullish() })).optional(),
  invoices: z.array(z.object({ status: z.string(), lineItem: z.array(z.object({ chargeItemReference: ReferenceNodeSchema.nullish() })).nullish() })).optional(),
});
export type PaymentHitNode = z.infer<typeof PaymentHit>;

/** For each patient (aliased calls, one request): their charges and their invoices. */
export const searchPaymentFor = (patientIds: string[]): GraphQLOperation<Record<string, PaymentHitNode>> => {
  const declarations = patientIds.map((_, index) => `$p${index}: [FhirSearchParamInput!]`).join(", ");
  const calls = patientIds
    .map(
      (_, index) => `
    c${index}: searchFhirChargeItems(params: $p${index}, count: 100, offset: 0) { chargeItems { id status identifier { system value } } }
    i${index}: searchFhirInvoices(params: $p${index}, count: 100, offset: 0) { invoices { status lineItem { chargeItemReference { ${REFERENCE} } } } }`,
    )
    .join("\n");
  return {
    name: "SearchLabPayment",
    query: `query SearchLabPayment(${declarations}) { ${calls} }`,
    variables: Object.fromEntries(patientIds.map((id, index) => [`p${index}`, [{ name: "patient", value: `Patient/${id}` }]])) as never,
    schema: z.record(z.string(), PaymentHit) as never,
  };
};
