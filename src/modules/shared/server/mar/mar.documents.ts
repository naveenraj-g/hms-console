import { z } from "zod";
import { CODEABLE_CONCEPT, REFERENCE } from "@/modules/shared/server/fhir/fragments";
import { CodeableConceptNodeSchema, ReferenceNodeSchema } from "@/modules/shared/server/fhir/nodes";
import type { GraphQLOperation } from "@/modules/shared/server/graphql";

type Param = { name: string; value: string };
export const PAGE = 100;
const Quantity = z.object({ value: z.union([z.number(), z.string()]).nullish(), unit: z.string().nullish() });

// -- The doctor's stay medicines (MedicationRequest) ----------------------------------------------------------------

export const RequestNodeSchema = z.object({
  id: z.string(),
  status: z.string(),
  identifier: z.array(z.object({ system: z.string().nullish(), value: z.string().nullish() })).nullish(),
  medicationCodeableConcept: CodeableConceptNodeSchema.nullish(),
  subject: ReferenceNodeSchema.nullish(),
  encounter: ReferenceNodeSchema.nullish(),
  dosageInstruction: z
    .array(
      z.object({
        text: z.string().nullish(),
        patientInstruction: z.string().nullish(),
        asNeededBoolean: z.boolean().nullish(),
        route: CodeableConceptNodeSchema.nullish(),
        timing: z
          .object({
            repeat: z
              .object({
                frequency: z.number().nullish(),
                period: z.union([z.number(), z.string()]).nullish(),
                periodUnit: z.string().nullish(),
                when: z.array(z.string()).nullish(),
                boundsPeriod: z.object({ start: z.string().nullish(), end: z.string().nullish() }).nullish(),
              })
              .nullish(),
          })
          .nullish(),
        doseAndRate: z.array(z.object({ doseQuantity: Quantity.nullish() })).nullish(),
      }),
    )
    .nullish(),
});
export type RequestNode = z.infer<typeof RequestNodeSchema>;

const REQUEST = `id status identifier { system value } medicationCodeableConcept { ${CODEABLE_CONCEPT} } subject { ${REFERENCE} } encounter { ${REFERENCE} }
  dosageInstruction { text patientInstruction asNeededBoolean route { ${CODEABLE_CONCEPT} } timing { repeat { frequency period periodUnit when boundsPeriod { start end } } } doseAndRate { doseQuantity { value unit } } }`;

const RequestsSchema = z.object({ searchFhirMedicationRequests: z.object({ medicationRequests: z.array(RequestNodeSchema) }) });

/** One page of the stay's medicines (any status: a stopped one is still shown when a dose was recorded for it). */
export const searchStayRequests = (stayId: string, offset: number): GraphQLOperation<z.infer<typeof RequestsSchema>> => ({
  name: "SearchStayMedicationRequests",
  query: `query SearchStayMedicationRequests($params: [FhirSearchParamInput!]) {
    searchFhirMedicationRequests(params: $params, count: ${PAGE}, offset: ${offset}) { medicationRequests { ${REQUEST} } }
  }`,
  variables: { params: [{ name: "encounter", value: `Encounter/${stayId}` }] satisfies Param[] } as never,
  schema: RequestsSchema,
});

const GetRequestSchema = z.object({ getFhirMedicationRequest: RequestNodeSchema.nullable() });
export const getStayRequest = (id: string): GraphQLOperation<z.infer<typeof GetRequestSchema>> => ({
  name: "GetStayMedicationRequest",
  query: `query GetStayMedicationRequest($id: String!) { getFhirMedicationRequest(id: $id) { ${REQUEST} } }`,
  variables: { id },
  schema: GetRequestSchema,
});

// -- What the nurse gave (MedicationAdministration) -----------------------------------------------------------------

export const AdministrationNodeSchema = z.object({
  id: z.string(),
  status: z.string(),
  identifier: z.array(z.object({ system: z.string().nullish(), value: z.string().nullish() })).nullish(),
  statusReason: z.array(z.object({ text: z.string().nullish() })).nullish(),
  effectiveDateTime: z.string().nullish(),
  performer: z.array(z.object({ actor: ReferenceNodeSchema.nullish() })).nullish(),
  request: ReferenceNodeSchema.nullish(),
  context: ReferenceNodeSchema.nullish(),
  subject: ReferenceNodeSchema.nullish(),
  supportingInformation: z.array(ReferenceNodeSchema).nullish(),
  dosage: z.object({ rateQuantity: Quantity.nullish() }).nullish(),
  note: z.array(z.object({ text: z.string().nullish() })).nullish(),
});
export type AdministrationNode = z.infer<typeof AdministrationNodeSchema>;

const ADMINISTRATION = `id status identifier { system value } statusReason { text } effectiveDateTime performer { actor { ${REFERENCE} } } request { ${REFERENCE} } context { ${REFERENCE} } subject { ${REFERENCE} } supportingInformation { ${REFERENCE} } dosage { rateQuantity { value unit } } note { text }`;
const AdministrationsSchema = z.object({ searchFhirMedicationAdministrations: z.object({ medicationAdministrations: z.array(AdministrationNodeSchema) }) });

const searchAdministrations = (name: string, params: Param[], offset: number): GraphQLOperation<z.infer<typeof AdministrationsSchema>> => ({
  name,
  query: `query ${name}($params: [FhirSearchParamInput!]) {
    searchFhirMedicationAdministrations(params: $params, count: ${PAGE}, offset: ${offset}) { medicationAdministrations { ${ADMINISTRATION} } }
  }`,
  variables: { params } as never,
  schema: AdministrationsSchema,
});

/** One page of everything recorded for the stay. */
export const searchStayAdministrations = (stayId: string, offset: number) => searchAdministrations("SearchStayAdministrations", [{ name: "context", value: `Encounter/${stayId}` }], offset);

/** What was recorded for one dose (found by its identifier). */
export const searchDoseByIdentifier = (system: string, value: string) => searchAdministrations("SearchDoseByIdentifier", [{ name: "identifier", value: `${system}|${value}` }], 0);

const GetAdministrationSchema = z.object({ getFhirMedicationAdministration: AdministrationNodeSchema.nullable() });
export const getAdministration = (id: string): GraphQLOperation<z.infer<typeof GetAdministrationSchema>> => ({
  name: "GetAdministration",
  query: `query GetAdministration($id: String!) { getFhirMedicationAdministration(id: $id) { ${ADMINISTRATION} } }`,
  variables: { id },
  schema: GetAdministrationSchema,
});

export const createAdministration = (input: Record<string, unknown>): GraphQLOperation<{ createFhirMedicationAdministration: { id: string } }> => ({
  name: "CreateAdministration",
  query: `mutation CreateAdministration($input: FhirMedicationAdministrationInput!) { createFhirMedicationAdministration(input: $input) { id } }`,
  variables: { input },
  schema: z.object({ createFhirMedicationAdministration: z.object({ id: z.string() }) }),
});

export const updateAdministration = (id: string, input: Record<string, unknown>): GraphQLOperation<{ updateFhirMedicationAdministration: { id: string } }> => ({
  name: "UpdateAdministration",
  query: `mutation UpdateAdministration($id: String!, $input: FhirMedicationAdministrationPatchInput!) { updateFhirMedicationAdministration(id: $id, input: $input) { id } }`,
  variables: { id, input },
  schema: z.object({ updateFhirMedicationAdministration: z.object({ id: z.string() }) }),
});

// -- What the pharmacy did (MedicationDispense, read only) -----------------------------------------------------------

export const DispenseNodeSchema = z.object({
  id: z.string(),
  status: z.string(),
  identifier: z.array(z.object({ system: z.string().nullish(), value: z.string().nullish() })).nullish(),
  quantity: Quantity.nullish(),
  whenHandedOver: z.string().nullish(),
  statusReasonCodeableConcept: z.object({ text: z.string().nullish() }).nullish(),
  note: z.array(z.object({ text: z.string().nullish() })).nullish(),
});
export type DispenseNode = z.infer<typeof DispenseNodeSchema>;
const DispensesSchema = z.object({ searchFhirMedicationDispenses: z.object({ medicationDispenses: z.array(DispenseNodeSchema) }) });

/** One page of the patient's dispenses (the pharmacy writes one per prescription, identified by the MedicationRequest's id). */
export const searchPatientDispenses = (patientId: string, offset: number): GraphQLOperation<z.infer<typeof DispensesSchema>> => ({
  name: "SearchStayDispenses",
  query: `query SearchStayDispenses($params: [FhirSearchParamInput!]) {
    searchFhirMedicationDispenses(params: $params, count: ${PAGE}, offset: ${offset}) { medicationDispenses { id status identifier { system value } quantity { value unit } whenHandedOver statusReasonCodeableConcept { text } note { text } } }
  }`,
  variables: { params: [{ name: "patient", value: `Patient/${patientId}` }] satisfies Param[] } as never,
  schema: DispensesSchema,
});
