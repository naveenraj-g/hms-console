import { conceptText } from "@/modules/shared/server/fhir/fhir-json";
import { modalityName, type LabReport, type LabResultValue, type LabSample, type LabScan } from "../../../entities/lab-work";
import type { ReportNode, ResultNode, SpecimenNode, StudyNode } from "./work.documents";

export const RESULT_SYSTEM = "urn:hms:lab-result";
export const SPECIMEN_SYSTEM = "urn:hms:lab-specimen";
export const REPORT_SYSTEM = "urn:hms:lab-report";
export const STUDY_SYSTEM = "urn:hms:lab-study";
/** The study's contrast line is kept as a note that starts with this. */
export const CONTRAST_PREFIX = "Contrast: ";
/** The flag as FHIR text only (a coding would make the FHIR server ask an outside terminology server). */
export const FLAG_TEXT = { H: "High", L: "Low", A: "Abnormal" } as const;
export const REMARK_NAME = "Remark";

const numberText = (value: number | string | null | undefined): string => (value === null || value === undefined ? "" : String(value));

export function toSample(node: SpecimenNode): LabSample {
  return {
    id: node.id,
    collectedAt: node.collection?.collectedDateTime ?? "",
    type: conceptText(node.type),
    note: node.note?.map((item) => item.text ?? "").filter(Boolean).join("\n") ?? "",
    by: node.collection?.collector?.display ?? "",
    volume: node.collection?.quantity?.value === null || node.collection?.quantity?.value === undefined ? "" : `${node.collection.quantity.value} ${node.collection.quantity.unit ?? ""}`.trim(),
    container: node.container?.[0]?.type?.text ?? "",
    method: node.collection?.method?.text ?? "",
  };
}

export function toScan(node: StudyNode): LabScan {
  const notes = node.note?.map((item) => item.text ?? "").filter(Boolean) ?? [];
  const modality = node.series?.[0]?.modality ?? node.modality?.[0];
  return {
    id: node.id,
    startedAt: node.started ?? "",
    modality: modality?.display ?? modalityName(modality?.code ?? ""),
    bodyPart: node.series?.[0]?.description ?? "",
    contrast: notes.find((text) => text.startsWith(CONTRAST_PREFIX))?.slice(CONTRAST_PREFIX.length) ?? "",
    note: notes.filter((text) => !text.startsWith(CONTRAST_PREFIX)).join("\n"),
  };
}

const flagOf = (node: ResultNode): LabResultValue["flag"] => {
  const text = conceptText(node.interpretation?.[0]);
  return text === FLAG_TEXT.H ? "H" : text === FLAG_TEXT.L ? "L" : text === FLAG_TEXT.A ? "A" : "";
};

/** The values of the test and the remark (kept on its own Observation named "Remark"). */
export function toResults(nodes: ResultNode[]): { results: LabResultValue[]; remark: string } {
  let remark = "";
  const results: LabResultValue[] = [];
  for (const node of nodes) {
    const analyte = node.code?.text ?? "";
    if (analyte === REMARK_NAME) {
      remark = node.valueString ?? "";
      continue;
    }
    const range = node.referenceRange?.[0];
    results.push({
      id: node.id,
      analyte,
      value: node.valueQuantity ? numberText(node.valueQuantity.value) : (node.valueString ?? ""),
      unit: node.valueQuantity?.unit ?? "",
      flag: flagOf(node),
      range: range?.text ?? (range?.low || range?.high ? [numberText(range.low?.value), numberText(range.high?.value)].join(" - ") : ""),
    });
  }
  return { results, remark };
}

export function toReport(node: ReportNode): LabReport {
  return { id: node.id, status: node.status === "final" ? "final" : "preliminary", conclusion: node.conclusion ?? "", issuedAt: node.issued ?? "", by: node.performer?.[0]?.display ?? "" };
}
