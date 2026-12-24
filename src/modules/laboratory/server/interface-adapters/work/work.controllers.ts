import "server-only";

import { getActor } from "@/modules/shared/server/auth/actor";
import { toFhirJson } from "@/modules/shared/server/fhir/fhir-json";
import type { Discipline } from "@/modules/shared/entities/diagnostics/order";
import type { RecordSampleInput, RecordScanInput, ReleaseReportInput, SaveResultsInput } from "../../../entities/lab-work";
import { laboratory } from "../../di";

export async function getWorkController(orderId: string, discipline: Discipline) {
  return laboratory("GetWork")(await getActor(), orderId, discipline);
}
export async function recordScanController(input: RecordScanInput) {
  return laboratory("RecordScan")(await getActor(), input);
}
export async function recordSampleController(input: RecordSampleInput) {
  return laboratory("RecordSample")(await getActor(), input);
}
export async function saveResultsController(input: SaveResultsInput) {
  return laboratory("SaveResults")(await getActor(), input);
}
export async function releaseReportController(input: ReleaseReportInput) {
  return laboratory("ReleaseReport")(await getActor(), input);
}

const FHIR_TYPE = { report: "DiagnosticReport", specimen: "Specimen", study: "ImagingStudy", request: "ServiceRequest", task: "Task", observation: "Observation" } as const;
const withType = (type: string, node: Record<string, unknown>) => toFhirJson(type, node);
const nameOf = (node: Record<string, unknown>): string => ((node.code as { text?: string } | undefined)?.text ?? FHIR_TYPE.observation);

/** One report for the "View report" drawer: `{ entity, fhir, related }`. The FHIR JSON tab has one tab per resource behind it. */
export async function viewReportController(orderId: string) {
  const { view, resources } = await laboratory("ViewReport")(await getActor(), orderId);
  const related = [
    ...(resources.study ? [{ title: FHIR_TYPE.study, fhir: withType(FHIR_TYPE.study, resources.study) }] : []),
    ...(resources.specimen ? [{ title: FHIR_TYPE.specimen, fhir: withType(FHIR_TYPE.specimen, resources.specimen) }] : []),
    ...resources.observations.map((node) => ({ title: nameOf(node), fhir: withType(FHIR_TYPE.observation, node) })),
    ...(resources.request ? [{ title: FHIR_TYPE.request, fhir: withType(FHIR_TYPE.request, resources.request) }] : []),
    ...(resources.task ? [{ title: FHIR_TYPE.task, fhir: withType(FHIR_TYPE.task, resources.task) }] : []),
  ];
  return { entity: view, fhir: resources.report ? withType(FHIR_TYPE.report, resources.report) : {}, fhirTitle: FHIR_TYPE.report, related };
}
