import { z } from "zod";
import { CODEABLE_CONCEPT, REFERENCE } from "@/modules/shared/server/fhir/fragments";
import { CodeableConceptNodeSchema, ReferenceNodeSchema } from "@/modules/shared/server/fhir/nodes";
import type { GraphQLOperation } from "@/modules/shared/server/graphql";

type Param = { name: string; value: string };
const Identifier = z.object({ system: z.string().nullish(), value: z.string().nullish() });
const Quantity = z.object({ value: z.union([z.number(), z.string()]).nullish(), unit: z.string().nullish() });

// -- Prescriptions (MedicationRequest) -----------------------------------------------------------------------------

const RequestNodeSchema = z.object({
  id: z.string(),
  status: z.string(),
  medicationCodeableConcept: CodeableConceptNodeSchema.nullish(),
  dosageInstruction: z.array(z.object({ text: z.string().nullish(), patientInstruction: z.string().nullish() })).nullish(),
  requester: ReferenceNodeSchema.nullish(),
  encounter: ReferenceNodeSchema.nullish(),
  subject: ReferenceNodeSchema.nullish(),
  authoredOn: z.string().nullish(),
  dispenseRequest: z.object({ quantity: Quantity.nullish() }).nullish(),
});
export type RequestNode = z.infer<typeof RequestNodeSchema>;

const FIELDS = `id status medicationCodeableConcept { ${CODEABLE_CONCEPT} } dosageInstruction { text patientInstruction } requester { ${REFERENCE} } encounter { ${REFERENCE} } subject { ${REFERENCE} } authoredOn dispenseRequest { quantity { value unit } }`;

const SearchSchema = z.object({
  searchFhirMedicationRequests: z.object({ medicationRequests: z.array(RequestNodeSchema), included: z.array(z.record(z.string(), z.unknown())).nullish() }),
});

/** The patient's active prescriptions (newest 100), with the doctors named in the same request. */
export const searchPrescriptions = (patientId: string): GraphQLOperation<z.infer<typeof SearchSchema>> => ({
  name: "SearchPharmacyPrescriptions",
  query: `query SearchPharmacyPrescriptions($params: [FhirSearchParamInput!], $include: [String!]) {
    searchFhirMedicationRequests(params: $params, count: 100, offset: 0, sort: "-_lastUpdated", include: $include) {
      medicationRequests { ${FIELDS} }
      included
    }
  }`,
  variables: { params: [{ name: "patient", value: `Patient/${patientId}` }, { name: "status", value: "active" }] satisfies Param[], include: ["MedicationRequest:requester"] } as never,
  schema: SearchSchema,
});

const GetSchema = z.object({ getFhirMedicationRequest: RequestNodeSchema.nullable() });

export const getPrescription = (id: string): GraphQLOperation<z.infer<typeof GetSchema>> => ({
  name: "GetPharmacyPrescription",
  query: `query GetPharmacyPrescription($id: String!) { getFhirMedicationRequest(id: $id) { ${FIELDS} } }`,
  variables: { id },
  schema: GetSchema,
});

// -- Payment (the billing desk's ChargeItems and Invoices) ---------------------------------------------------------

const PaymentSchema = z.object({
  searchFhirChargeItems: z.object({ chargeItems: z.array(z.object({ id: z.string(), status: z.string(), identifier: z.array(Identifier).nullish(), quantity: Quantity.nullish() })) }),
  searchFhirInvoices: z.object({
    invoices: z.array(z.object({ status: z.string(), lineItem: z.array(z.object({ chargeItemReference: ReferenceNodeSchema.nullish() })).nullish() })),
  }),
});
export type PaymentNode = z.infer<typeof PaymentSchema>;

/** The patient's charges and invoices, in one request. */
export const searchPayment = (patientId: string): GraphQLOperation<PaymentNode> => ({
  name: "SearchPharmacyPayment",
  query: `query SearchPharmacyPayment($params: [FhirSearchParamInput!]) {
    searchFhirChargeItems(params: $params, count: 100, offset: 0) { chargeItems { id status identifier { system value } quantity { value unit } } }
    searchFhirInvoices(params: $params, count: 100, offset: 0) { invoices { status lineItem { chargeItemReference { ${REFERENCE} } } } }
  }`,
  variables: { params: [{ name: "patient", value: `Patient/${patientId}` }] satisfies Param[] } as never,
  schema: PaymentSchema,
});

// -- Dispenses (MedicationDispense) --------------------------------------------------------------------------------

const DispenseNodeSchema = z.object({
  id: z.string(),
  status: z.string(),
  identifier: z.array(Identifier).nullish(),
  quantity: Quantity.nullish(),
  whenHandedOver: z.string().nullish(),
  whenPrepared: z.string().nullish(),
  statusReasonCodeableConcept: z.object({ text: z.string().nullish() }).nullish(),
  note: z.array(z.object({ text: z.string().nullish() })).nullish(),
  performer: z.array(z.object({ actor: ReferenceNodeSchema.nullish() })).nullish(),
});
export type DispenseNode = z.infer<typeof DispenseNodeSchema>;
const DispensesSchema = z.object({ searchFhirMedicationDispenses: z.object({ medicationDispenses: z.array(DispenseNodeSchema) }) });

export const searchDispenses = (patientId: string): GraphQLOperation<z.infer<typeof DispensesSchema>> => ({
  name: "SearchPharmacyDispenses",
  query: `query SearchPharmacyDispenses($params: [FhirSearchParamInput!]) {
    searchFhirMedicationDispenses(params: $params, count: 100, offset: 0) {
      medicationDispenses { id status identifier { system value } quantity { value unit } whenHandedOver whenPrepared statusReasonCodeableConcept { text } note { text } performer { actor { ${REFERENCE} } } }
    }
  }`,
  variables: { params: [{ name: "patient", value: `Patient/${patientId}` }] satisfies Param[] } as never,
  schema: DispensesSchema,
});

export const createDispense = (input: Record<string, unknown>): GraphQLOperation<{ createFhirMedicationDispense: { id: string } }> => ({
  name: "CreatePharmacyDispense",
  query: `mutation CreatePharmacyDispense($input: FhirMedicationDispenseInput!) { createFhirMedicationDispense(input: $input) { id } }`,
  variables: { input },
  schema: z.object({ createFhirMedicationDispense: z.object({ id: z.string() }) }),
});

export const updateDispense = (id: string, input: Record<string, unknown>): GraphQLOperation<{ updateFhirMedicationDispense: { id: string } }> => ({
  name: "UpdatePharmacyDispense",
  query: `mutation UpdatePharmacyDispense($id: String!, $input: FhirMedicationDispensePatchInput!) { updateFhirMedicationDispense(id: $id, input: $input) { id } }`,
  variables: { id, input },
  schema: z.object({ updateFhirMedicationDispense: z.object({ id: z.string() }) }),
});
