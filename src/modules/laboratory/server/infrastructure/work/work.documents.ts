import { z } from "zod";
import { CODEABLE_CONCEPT, REFERENCE } from "@/modules/shared/server/fhir/fragments";
import { CodeableConceptNodeSchema, ReferenceNodeSchema } from "@/modules/shared/server/fhir/nodes";
import type { GraphQLOperation } from "@/modules/shared/server/graphql";

type Param = { name: string; value: string };
const Quantity = z.object({ value: z.union([z.number(), z.string()]).nullish(), unit: z.string().nullish() });

// -- Specimen ------------------------------------------------------------------------------------------------

const SpecimenSchema = z.object({
  id: z.string(),
  type: CodeableConceptNodeSchema.nullish(),
  collection: z
    .object({ collectedDateTime: z.string().nullish(), collector: ReferenceNodeSchema.nullish(), quantity: Quantity.nullish(), method: z.object({ text: z.string().nullish() }).nullish() })
    .nullish(),
  container: z.array(z.object({ type: z.object({ text: z.string().nullish() }).nullish() })).nullish(),
  note: z.array(z.object({ text: z.string().nullish() })).nullish(),
});
export type SpecimenNode = z.infer<typeof SpecimenSchema>;

export const searchSpecimen = (identifier: string): GraphQLOperation<{ searchFhirSpecimens: { specimens: SpecimenNode[] } }> => ({
  name: "SearchLabSpecimen",
  query: `query SearchLabSpecimen($params: [FhirSearchParamInput!]) {
    searchFhirSpecimens(params: $params, count: 1, offset: 0) {
      specimens { id type { ${CODEABLE_CONCEPT} } collection { collectedDateTime collector { ${REFERENCE} } quantity { value unit } method { text } } container { type { text } } note { text } }
    }
  }`,
  variables: { params: [{ name: "identifier", value: identifier }] satisfies Param[] } as never,
  schema: z.object({ searchFhirSpecimens: z.object({ specimens: z.array(SpecimenSchema) }) }),
});

export const createSpecimen = (input: Record<string, unknown>): GraphQLOperation<{ createFhirSpecimen: { id: string } }> => ({
  name: "CreateLabSpecimen",
  query: `mutation CreateLabSpecimen($input: FhirSpecimenInput!) { createFhirSpecimen(input: $input) { id } }`,
  variables: { input },
  schema: z.object({ createFhirSpecimen: z.object({ id: z.string() }) }),
});

// -- Scan (ImagingStudy) -------------------------------------------------------------------------------------

const Coding = z.object({ system: z.string().nullish(), code: z.string().nullish(), display: z.string().nullish() });
const StudySchema = z.object({
  id: z.string(),
  started: z.string().nullish(),
  modality: z.array(Coding).nullish(),
  description: z.string().nullish(),
  note: z.array(z.object({ text: z.string().nullish() })).nullish(),
  series: z.array(z.object({ description: z.string().nullish(), modality: Coding.nullish() })).nullish(),
});
export type StudyNode = z.infer<typeof StudySchema>;

export const searchStudy = (identifier: string): GraphQLOperation<{ searchFhirImagingStudies: { imagingStudies: StudyNode[] } }> => ({
  name: "SearchLabStudy",
  query: `query SearchLabStudy($params: [FhirSearchParamInput!]) {
    searchFhirImagingStudies(params: $params, count: 1, offset: 0) {
      imagingStudies { id started modality { system code display } description note { text } series { description modality { system code display } } }
    }
  }`,
  variables: { params: [{ name: "identifier", value: identifier }] satisfies Param[] } as never,
  schema: z.object({ searchFhirImagingStudies: z.object({ imagingStudies: z.array(StudySchema) }) }),
});

export const createStudy = (input: Record<string, unknown>): GraphQLOperation<{ createFhirImagingStudy: { id: string } }> => ({
  name: "CreateLabStudy",
  query: `mutation CreateLabStudy($input: FhirImagingStudyInput!) { createFhirImagingStudy(input: $input) { id } }`,
  variables: { input },
  schema: z.object({ createFhirImagingStudy: z.object({ id: z.string() }) }),
});

// -- Results (Observations) ----------------------------------------------------------------------------------

const ResultSchema = z.object({
  id: z.string(),
  identifier: z.array(z.object({ system: z.string().nullish(), value: z.string().nullish() })).nullish(),
  code: CodeableConceptNodeSchema.nullish(),
  valueQuantity: Quantity.nullish(),
  valueString: z.string().nullish(),
  interpretation: z.array(CodeableConceptNodeSchema).nullish(),
  referenceRange: z.array(z.object({ low: Quantity.nullish(), high: Quantity.nullish(), text: z.string().nullish() })).nullish(),
  note: z.array(z.object({ text: z.string().nullish() })).nullish(),
});
export type ResultNode = z.infer<typeof ResultSchema>;

export const searchResults = (orderId: string): GraphQLOperation<{ searchFhirObservations: { observations: ResultNode[] } }> => ({
  name: "SearchLabResults",
  query: `query SearchLabResults($params: [FhirSearchParamInput!]) {
    searchFhirObservations(params: $params, count: 100, offset: 0) {
      observations {
        id identifier { system value } code { ${CODEABLE_CONCEPT} } valueQuantity { value unit } valueString
        interpretation { ${CODEABLE_CONCEPT} } referenceRange { low { value unit } high { value unit } text } note { text }
      }
    }
  }`,
  variables: { params: [{ name: "based-on", value: `ServiceRequest/${orderId}` }] satisfies Param[] } as never,
  schema: z.object({ searchFhirObservations: z.object({ observations: z.array(ResultSchema) }) }),
});

export const createResult = (input: Record<string, unknown>): GraphQLOperation<{ createFhirObservation: { id: string } }> => ({
  name: "CreateLabResult",
  query: `mutation CreateLabResult($input: FhirObservationInput!) { createFhirObservation(input: $input) { id } }`,
  variables: { input },
  schema: z.object({ createFhirObservation: z.object({ id: z.string() }) }),
});

export const updateResult = (id: string, input: Record<string, unknown>): GraphQLOperation<{ updateFhirObservation: { id: string } }> => ({
  name: "UpdateLabResult",
  query: `mutation UpdateLabResult($id: String!, $input: FhirObservationPatchInput!) { updateFhirObservation(id: $id, input: $input) { id } }`,
  variables: { id, input },
  schema: z.object({ updateFhirObservation: z.object({ id: z.string() }) }),
});

// -- Report (DiagnosticReport) -------------------------------------------------------------------------------

const ReportSchema = z.object({
  id: z.string(),
  status: z.string(),
  conclusion: z.string().nullish(),
  issued: z.string().nullish(),
  performer: z.array(ReferenceNodeSchema).nullish(),
});
export type ReportNode = z.infer<typeof ReportSchema>;

export const searchReport = (orderId: string): GraphQLOperation<{ searchFhirDiagnosticReports: { diagnosticReports: ReportNode[] } }> => ({
  name: "SearchLabReport",
  query: `query SearchLabReport($params: [FhirSearchParamInput!]) {
    searchFhirDiagnosticReports(params: $params, count: 1, offset: 0) { diagnosticReports { id status conclusion issued performer { ${REFERENCE} } } }
  }`,
  variables: { params: [{ name: "based-on", value: `ServiceRequest/${orderId}` }] satisfies Param[] } as never,
  schema: z.object({ searchFhirDiagnosticReports: z.object({ diagnosticReports: z.array(ReportSchema) }) }),
});

export const createReport = (input: Record<string, unknown>): GraphQLOperation<{ createFhirDiagnosticReport: { id: string } }> => ({
  name: "CreateLabReport",
  query: `mutation CreateLabReport($input: FhirDiagnosticReportInput!) { createFhirDiagnosticReport(input: $input) { id } }`,
  variables: { input },
  schema: z.object({ createFhirDiagnosticReport: z.object({ id: z.string() }) }),
});

export const updateReport = (id: string, input: Record<string, unknown>): GraphQLOperation<{ updateFhirDiagnosticReport: { id: string } }> => ({
  name: "UpdateLabReport",
  query: `mutation UpdateLabReport($id: String!, $input: FhirDiagnosticReportPatchInput!) { updateFhirDiagnosticReport(id: $id, input: $input) { id } }`,
  variables: { id, input },
  schema: z.object({ updateFhirDiagnosticReport: z.object({ id: z.string() }) }),
});

// -- Order and Task status -----------------------------------------------------------------------------------

export const updateTaskStatus = (id: string, status: string): GraphQLOperation<{ updateFhirTask: { id: string } }> => ({
  name: "UpdateLabTask",
  query: `mutation UpdateLabTask($id: String!, $input: FhirTaskPatchInput!) { updateFhirTask(id: $id, input: $input) { id } }`,
  variables: { id, input: { status } },
  schema: z.object({ updateFhirTask: z.object({ id: z.string() }) }),
});

export const updateRequestStatus = (id: string, status: string): GraphQLOperation<{ updateFhirServiceRequest: { id: string } }> => ({
  name: "UpdateLabRequest",
  query: `mutation UpdateLabRequest($id: String!, $input: FhirServiceRequestPatchInput!) { updateFhirServiceRequest(id: $id, input: $input) { id } }`,
  variables: { id, input: { status } },
  schema: z.object({ updateFhirServiceRequest: z.object({ id: z.string() }) }),
});
