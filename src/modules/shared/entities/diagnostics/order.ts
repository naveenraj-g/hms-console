import type { DiagnosticReport, ImagingStudy, LabTask, ResultObservation, ServiceRequest, Specimen } from "./fhir";

export type Discipline = "pathology" | "radiology";
export const DISCIPLINES: Discipline[] = ["pathology", "radiology"];

/** Which laboratory desk an order goes to; procedures (endoscopy, ECG, ...) go to neither. */
export const disciplineOf = (category: string): Discipline | null => (category === "laboratory" ? "pathology" : category === "imaging" ? "radiology" : null);

export interface DiagnosticPatient {
  id: string;
  name: string;
  gender: "male" | "female" | "other" | "unknown";
  /** Absent when the birth date is unknown. */
  age?: number;
}

/** An order as the laboratory sees it: the doctor's ServiceRequest and who it is for. */
export interface LabOrder {
  request: ServiceRequest;
  patient: DiagnosticPatient;
  source: "outpatient" | "inpatient";
}

/** What the laboratory has done on one order so far. */
export interface Work {
  /** The laboratory accepted (or declined) the order. */
  task?: LabTask;
  specimen?: Specimen;
  /** Samples that were rejected stay on record. */
  rejected?: Specimen[];
  study?: ImagingStudy;
  results?: ResultObservation[];
}

/** A released report with the values it covers, so whoever opens it needs nothing else. */
export interface ReleasedReport {
  report: DiagnosticReport;
  patient: DiagnosticPatient;
  discipline: Discipline;
  tests: { orderId: string; name: string; results: ResultObservation[] }[];
}

/** Where a report's file opens (the server checks who may, and sends the browser to a short-lived link). */
export const reportFileHref = (fileId: string) => `/api/laboratory/reports/file?id=${encodeURIComponent(fileId)}`;

export const AMENDMENT_REASON_URL = "https://hms.drgodly.com/fhir/StructureDefinition/amendment-reason";

/** Reports nobody has replaced: what the doctor and the desk lists should show. */
export const currentReports = (reports: ReleasedReport[]) => {
  const replaced = new Set(reports.flatMap((item) => item.report.relatesTo?.map((link) => link.target.reference) ?? []));
  return reports.filter((item) => !replaced.has(`DiagnosticReport/${item.report.id}`));
};

/** Every version of one report, newest first (the current one, then the ones it replaced). */
export const versionsOf = (reports: ReleasedReport[], current: ReleasedReport) => {
  const chain = [current];
  for (let link = current.report.relatesTo?.[0]; link;) {
    const earlier = reports.find((item) => `DiagnosticReport/${item.report.id}` === link!.target.reference);
    if (!earlier) break;
    chain.push(earlier);
    link = earlier.report.relatesTo?.[0];
  }
  return chain;
};

/** Where an order stands for the doctor who placed it. */
export type OrderProgress = "declined" | "accepted" | "collected" | "scanned" | "resulted" | "preliminary" | "completed" | null;
export const progressOf = (orderId: string, work: Work | undefined, reports: ReleasedReport[]): OrderProgress => {
  const report = currentReports(reports).find((item) => item.tests.some((test) => test.orderId === orderId));
  if (report) return report.report.status === "preliminary" ? "preliminary" : "completed";
  if (work?.task?.status === "rejected") return "declined";
  if (work?.results) return "resulted";
  if (work?.study) return "scanned";
  if (work?.specimen) return "collected";
  return work?.task ? "accepted" : null;
};

export const testName = (order: LabOrder) => order.request.code.text ?? "";
export const flagOf = (result: ResultObservation) => result.interpretation?.[0]?.coding?.[0]?.code as "H" | "L" | "A" | undefined;
