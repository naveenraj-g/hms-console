import { z } from "zod";
import { CODEABLE_CONCEPT, REFERENCE } from "@/modules/shared/server/fhir/fragments";
import { CodeableConceptNodeSchema, ReferenceNodeSchema } from "@/modules/shared/server/fhir/nodes";
import type { GraphQLOperation } from "@/modules/shared/server/graphql";

type Param = { name: string; value: string };
const Money = z.object({ value: z.union([z.number(), z.string()]).nullish(), currency: z.string().nullish() });
const Identifier = z.object({ system: z.string().nullish(), value: z.string().nullish() });

// -- Orders (ServiceRequest) ---------------------------------------------------------------------------------------

const RequestNodeSchema = z.object({
  id: z.string(),
  status: z.string(),
  category: z.array(CodeableConceptNodeSchema).nullish(),
  code: CodeableConceptNodeSchema.nullish(),
  requester: ReferenceNodeSchema.nullish(),
  encounter: ReferenceNodeSchema.nullish(),
  authoredOn: z.string().nullish(),
});
export type RequestNode = z.infer<typeof RequestNodeSchema>;
const RequestsSchema = z.object({
  searchFhirServiceRequests: z.object({ serviceRequests: z.array(RequestNodeSchema), included: z.array(z.record(z.string(), z.unknown())).nullish() }),
});

/** The patient's orders (newest 100), with the doctors named in the same request. Active and finished ones. */
export const searchOrders = (patientId: string): GraphQLOperation<z.infer<typeof RequestsSchema>> => ({
  name: "SearchBillingOrders",
  query: `query SearchBillingOrders($params: [FhirSearchParamInput!], $include: [String!]) {
    searchFhirServiceRequests(params: $params, count: 100, offset: 0, sort: "-authored", include: $include) {
      serviceRequests { id status category { ${CODEABLE_CONCEPT} } code { ${CODEABLE_CONCEPT} } requester { ${REFERENCE} } encounter { ${REFERENCE} } authoredOn }
      included
    }
  }`,
  variables: { params: [{ name: "patient", value: `Patient/${patientId}` }, { name: "status", value: "active,completed" }] satisfies Param[], include: ["ServiceRequest:requester"] } as never,
  schema: RequestsSchema,
});

// -- Prescribed medicines (MedicationRequest) ----------------------------------------------------------------------

const MedicineNodeSchema = z.object({
  id: z.string(),
  status: z.string(),
  medicationCodeableConcept: CodeableConceptNodeSchema.nullish(),
  dosageInstruction: z.array(z.object({ text: z.string().nullish(), patientInstruction: z.string().nullish() })).nullish(),
  requester: ReferenceNodeSchema.nullish(),
  encounter: ReferenceNodeSchema.nullish(),
  authoredOn: z.string().nullish(),
  dispenseRequest: z.object({ quantity: z.object({ value: z.union([z.number(), z.string()]).nullish(), unit: z.string().nullish() }).nullish() }).nullish(),
});
export type MedicineNode = z.infer<typeof MedicineNodeSchema>;
const MedicinesSchema = z.object({
  searchFhirMedicationRequests: z.object({ medicationRequests: z.array(MedicineNodeSchema), included: z.array(z.record(z.string(), z.unknown())).nullish() }),
});

/** The patient's active prescriptions (newest 100), with the doctors named in the same request. Stopped or cancelled ones are not billed. */
export const searchMedicines = (patientId: string): GraphQLOperation<z.infer<typeof MedicinesSchema>> => ({
  name: "SearchBillingMedicines",
  query: `query SearchBillingMedicines($params: [FhirSearchParamInput!], $include: [String!]) {
    searchFhirMedicationRequests(params: $params, count: 100, offset: 0, sort: "-_lastUpdated", include: $include) {
      medicationRequests { id status medicationCodeableConcept { ${CODEABLE_CONCEPT} } dosageInstruction { text patientInstruction } requester { ${REFERENCE} } encounter { ${REFERENCE} } authoredOn dispenseRequest { quantity { value unit } } }
      included
    }
  }`,
  variables: { params: [{ name: "patient", value: `Patient/${patientId}` }, { name: "status", value: "active" }] satisfies Param[], include: ["MedicationRequest:requester"] } as never,
  schema: MedicinesSchema,
});

// -- Charges (ChargeItem) ------------------------------------------------------------------------------------------

const ChargeNodeSchema = z.object({
  id: z.string(),
  status: z.string(),
  identifier: z.array(Identifier).nullish(),
  code: CodeableConceptNodeSchema.nullish(),
  quantity: z.object({ value: z.union([z.number(), z.string()]).nullish(), unit: z.string().nullish() }).nullish(),
  priceOverride: Money.nullish(),
  overrideReason: z.string().nullish(),
  enteredDate: z.string().nullish(),
  enterer: ReferenceNodeSchema.nullish(),
});
export type ChargeNode = z.infer<typeof ChargeNodeSchema>;
const ChargesSchema = z.object({ searchFhirChargeItems: z.object({ chargeItems: z.array(ChargeNodeSchema) }) });

export const searchCharges = (patientId: string): GraphQLOperation<z.infer<typeof ChargesSchema>> => ({
  name: "SearchBillingCharges",
  query: `query SearchBillingCharges($params: [FhirSearchParamInput!]) {
    searchFhirChargeItems(params: $params, count: 100, offset: 0) {
      chargeItems { id status identifier { system value } code { ${CODEABLE_CONCEPT} } quantity { value unit } priceOverride { value currency } overrideReason enteredDate enterer { ${REFERENCE} } }
    }
  }`,
  variables: { params: [{ name: "patient", value: `Patient/${patientId}` }] satisfies Param[] } as never,
  schema: ChargesSchema,
});

export const createCharge = (input: Record<string, unknown>): GraphQLOperation<{ createFhirChargeItem: { id: string } }> => ({
  name: "CreateBillingCharge",
  query: `mutation CreateBillingCharge($input: FhirChargeItemInput!) { createFhirChargeItem(input: $input) { id } }`,
  variables: { input },
  schema: z.object({ createFhirChargeItem: z.object({ id: z.string() }) }),
});

export const updateCharge = (id: string, input: Record<string, unknown>): GraphQLOperation<{ updateFhirChargeItem: { id: string } }> => ({
  name: "UpdateBillingCharge",
  query: `mutation UpdateBillingCharge($id: String!, $input: FhirChargeItemPatchInput!) { updateFhirChargeItem(id: $id, input: $input) { id } }`,
  variables: { id, input },
  schema: z.object({ updateFhirChargeItem: z.object({ id: z.string() }) }),
});

// -- Invoices ------------------------------------------------------------------------------------------------------

const InvoiceNodeSchema = z.object({
  id: z.string(),
  status: z.string(),
  date: z.string().nullish(),
  totalGross: Money.nullish(),
  lineItem: z
    .array(z.object({ chargeItemReference: ReferenceNodeSchema.nullish(), priceComponent: z.array(z.object({ type: z.string().nullish(), amount: Money.nullish() })).nullish() }))
    .nullish(),
  note: z.array(z.object({ text: z.string().nullish(), time: z.string().nullish() })).nullish(),
});
export type InvoiceNode = z.infer<typeof InvoiceNodeSchema>;
const InvoicesSchema = z.object({ searchFhirInvoices: z.object({ invoices: z.array(InvoiceNodeSchema) }) });

export const searchInvoices = (patientId: string): GraphQLOperation<z.infer<typeof InvoicesSchema>> => ({
  name: "SearchBillingInvoices",
  query: `query SearchBillingInvoices($params: [FhirSearchParamInput!]) {
    searchFhirInvoices(params: $params, count: 100, offset: 0, sort: "-date") {
      invoices { id status date totalGross { value currency } lineItem { chargeItemReference { ${REFERENCE} } priceComponent { type amount { value currency } } } note { text time } }
    }
  }`,
  variables: { params: [{ name: "patient", value: `Patient/${patientId}` }] satisfies Param[] } as never,
  schema: InvoicesSchema,
});

export const createInvoice = (input: Record<string, unknown>): GraphQLOperation<{ createFhirInvoice: { id: string } }> => ({
  name: "CreateBillingInvoice",
  query: `mutation CreateBillingInvoice($input: FhirInvoiceInput!) { createFhirInvoice(input: $input) { id } }`,
  variables: { input },
  schema: z.object({ createFhirInvoice: z.object({ id: z.string() }) }),
});

export const updateInvoice = (id: string, input: Record<string, unknown>): GraphQLOperation<{ updateFhirInvoice: { id: string } }> => ({
  name: "UpdateBillingInvoice",
  query: `mutation UpdateBillingInvoice($id: String!, $input: FhirInvoicePatchInput!) { updateFhirInvoice(id: $id, input: $input) { id } }`,
  variables: { id, input },
  schema: z.object({ updateFhirInvoice: z.object({ id: z.string() }) }),
});

// -- Prices (ActivityDefinition -> ChargeItemDefinition) -----------------------------------------------------------

const LOINC = "http://loinc.org";
const ActivityHit = z.object({ activityDefinitions: z.array(z.object({ id: z.string() })) });
const DefinitionHit = z.object({
  chargeItemDefinitions: z.array(
    z.object({
      id: z.string(),
      url: z.string().nullish(),
      status: z.string().nullish(),
      propertyGroup: z
        .array(z.object({ priceComponent: z.array(z.object({ type: z.string().nullish(), code: z.object({ text: z.string().nullish() }).nullish(), amount: Money.nullish() })).nullish() }))
        .nullish(),
    }),
  ),
});
export type DefinitionNode = z.infer<typeof DefinitionHit>["chargeItemDefinitions"][number];

/** One request with a search for each code (aliased calls), so any number of tests costs one call. */
function aliased<T extends z.ZodTypeAny>(name: string, field: string, selection: string, searches: Param[][], schema: T): GraphQLOperation<Record<string, z.infer<T>>> {
  const declarations = searches.map((_, index) => `$p${index}: [FhirSearchParamInput!]`).join(", ");
  const calls = searches.map((_, index) => `a${index}: ${field}(params: $p${index}, count: 1, offset: 0) { ${selection} }`).join("\n");
  const variables = Object.fromEntries(searches.map((params, index) => [`p${index}`, params]));
  return {
    name,
    query: `query ${name}(${declarations}) { ${calls} }`,
    variables: variables as never,
    schema: z.record(z.string(), schema) as never,
  };
}

export const findActivityDefinitions = (codes: string[]) =>
  aliased("FindBillingActivities", "searchFhirActivityDefinitions", "activityDefinitions { id }", codes.map((code) => [{ name: "identifier", value: `${LOINC}|${code}` }]), ActivityHit);

export const findChargeDefinitions = (activityIds: string[]) =>
  aliased(
    "FindBillingChargeDefinitions",
    "searchFhirChargeItemDefinitions",
    "chargeItemDefinitions { id url status propertyGroup { priceComponent { type code { text } amount { value currency } } } }",
    activityIds.map((id) => [{ name: "instance", value: `ActivityDefinition/${id}` }]),
    DefinitionHit,
  );

/** The price definition of each medicine, found by the medicine's own code: the clinic's price files carry the code as an identifier (`<system>|<code>`). */
export const findMedicineChargeDefinitions = (keys: { system: string; code: string }[]) =>
  aliased(
    "FindBillingMedicinePrices",
    "searchFhirChargeItemDefinitions",
    "chargeItemDefinitions { id url status propertyGroup { priceComponent { type code { text } amount { value currency } } } }",
    keys.map((key) => [{ name: "identifier", value: `${key.system}|${key.code}` }]),
    DefinitionHit,
  );

// -- The pharmacy's decisions (MedicationDispense) -----------------------------------------------------------------

const DispenseNodeSchema = z.object({
  id: z.string(),
  status: z.string(),
  identifier: z.array(Identifier).nullish(),
  quantity: z.object({ value: z.union([z.number(), z.string()]).nullish(), unit: z.string().nullish() }).nullish(),
  statusReasonCodeableConcept: z.object({ text: z.string().nullish() }).nullish(),
  note: z.array(z.object({ text: z.string().nullish() })).nullish(),
});
export type DispenseNode = z.infer<typeof DispenseNodeSchema>;
const DispensesSchema = z.object({ searchFhirMedicationDispenses: z.object({ medicationDispenses: z.array(DispenseNodeSchema) }) });

/** The patient's dispenses (the pharmacist's decision for each prescription, found by the identifier `urn:hms:dispense|<request id>`). */
export const searchDispenses = (patientId: string): GraphQLOperation<z.infer<typeof DispensesSchema>> => ({
  name: "SearchBillingDispenses",
  query: `query SearchBillingDispenses($params: [FhirSearchParamInput!]) {
    searchFhirMedicationDispenses(params: $params, count: 100, offset: 0) {
      medicationDispenses { id status identifier { system value } quantity { value unit } statusReasonCodeableConcept { text } note { text } }
    }
  }`,
  variables: { params: [{ name: "patient", value: `Patient/${patientId}` }] satisfies Param[] } as never,
  schema: DispensesSchema,
});
