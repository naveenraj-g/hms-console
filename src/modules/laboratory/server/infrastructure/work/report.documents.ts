import { z } from "zod";
import { CODEABLE_CONCEPT, META, REFERENCE } from "@/modules/shared/server/fhir/fragments";
import type { GraphQLOperation } from "@/modules/shared/server/graphql";

/**
 * Every element of the resources behind one report, as the gateway gives them, so the "View report" drawer can show them as
 * FHIR JSON. Raw objects on purpose (not our own types): this is for showing, not for working with.
 */
const Raw = z.record(z.string(), z.unknown());
const Schema = z.object({
  report: z.object({ diagnosticReports: z.array(Raw) }),
  specimen: z.object({ specimens: z.array(Raw) }),
  study: z.object({ imagingStudies: z.array(Raw) }),
  results: z.object({ observations: z.array(Raw) }),
  task: z.object({ tasks: z.array(Raw) }),
  request: Raw.nullish(),
});
export type ReportResources = z.infer<typeof Schema>;

const CC = CODEABLE_CONCEPT;
const REF = REFERENCE;

export const loadReportResources = (orderId: string, identifiers: { report: string; specimen: string; study: string }): GraphQLOperation<ReportResources> => ({
  name: "LoadLabReportResources",
  query: `query LoadLabReportResources($report: [FhirSearchParamInput!], $specimen: [FhirSearchParamInput!], $study: [FhirSearchParamInput!], $results: [FhirSearchParamInput!], $task: [FhirSearchParamInput!], $id: String!) {
    report: searchFhirDiagnosticReports(params: $report, count: 1, offset: 0) {
      diagnosticReports {
        id meta { ${META} } identifier { system value } basedOn { ${REF} } status category { ${CC} } code { ${CC} }
        subject { ${REF} } effectiveDateTime issued performer { ${REF} } specimen { ${REF} } imagingStudy { ${REF} } result { ${REF} } conclusion
      }
    }
    specimen: searchFhirSpecimens(params: $specimen, count: 1, offset: 0) {
      specimens {
        id meta { ${META} } identifier { system value } status type { ${CC} } subject { ${REF} } request { ${REF} }
        collection { collectedDateTime collector { ${REF} } method { ${CC} } quantity { value unit } }
        container { type { ${CC} } additiveCodeableConcept { ${CC} } } note { text }
      }
    }
    study: searchFhirImagingStudies(params: $study, count: 1, offset: 0) {
      imagingStudies {
        id meta { ${META} } identifier { system value } status modality { system code display } subject { ${REF} } basedOn { ${REF} }
        started description note { text } series { uid number description modality { system code display } }
      }
    }
    results: searchFhirObservations(params: $results, count: 100, offset: 0) {
      observations {
        id meta { ${META} } identifier { system value } status category { ${CC} } code { ${CC} } subject { ${REF} }
        basedOn { ${REF} } specimen { ${REF} } derivedFrom { ${REF} } performer { ${REF} } effectiveDateTime issued
        valueQuantity { value unit } valueString interpretation { ${CC} }
        referenceRange { low { value unit } high { value unit } text } method { ${CC} } note { text }
      }
    }
    task: searchFhirTasks(params: $task, count: 1, offset: 0) {
      tasks { id meta { ${META} } identifier { system value } status intent focus { ${REF} } owner { ${REF} } statusReason { ${CC} } authoredOn lastModified }
    }
    request: getFhirServiceRequest(id: $id) {
      id meta { ${META} } identifier { system value } status intent priority category { ${CC} } code { ${CC} } subject { ${REF} }
      requester { ${REF} } authoredOn reasonCode { ${CC} } patientInstruction note { text }
    }
  }`,
  variables: {
    id: orderId,
    report: [{ name: "identifier", value: identifiers.report }],
    specimen: [{ name: "identifier", value: identifiers.specimen }],
    study: [{ name: "identifier", value: identifiers.study }],
    results: [{ name: "based-on", value: `ServiceRequest/${orderId}` }],
    task: [{ name: "focus", value: `ServiceRequest/${orderId}` }],
  } as never,
  schema: Schema,
});
