/** One released report, laid out for reading: what the "View report" drawer shows (the FHIR JSON travels beside it). */
export interface LabReportView {
  test: string;
  /** LOINC code of the test and LOINC's name for it; empty for an order typed by hand. */
  testCode: string;
  officialName: string;
  patient: { name: string; identifier: string; gender: string; age: string };
  /** What the paper prints as its number: the report's id. */
  reportNumber: string;
  /** The doctor's note for the patient on the order, when there is one. */
  instruction: string;
  doctor: string;
  orderedAt: string;
  priority: string;
  reason: string;
  status: "preliminary" | "final";
  issuedAt: string;
  /** Who released it. */
  by: string;
  conclusion: string;
  discipline: "pathology" | "radiology";
  scan: { startedAt: string; modality: string; bodyPart: string; contrast: string; note: string } | null;
  sample: { id: string; type: string; collectedAt: string; by: string; volume: string; container: string; method: string; note: string } | null;
  results: { analyte: string; value: string; unit: string; flag: "" | "H" | "L" | "A"; range: string }[];
  remark: string;
}

/** The FHIR resources behind a report, as the gateway gives them (for the JSON tab). */
export interface LabReportResources {
  report: Record<string, unknown> | null;
  specimen: Record<string, unknown> | null;
  study: Record<string, unknown> | null;
  request: Record<string, unknown> | null;
  task: Record<string, unknown> | null;
  observations: Record<string, unknown>[];
}
