import { z } from "zod";
import type { LabOrder } from "./lab-order";
import type { LabAnalyte, LabDefinition, LabSampleGuide } from "./lab-template";

/** The sample taken for one order. */
export interface LabSample {
  id: string;
  collectedAt: string;
  type: string;
  note: string;
  by: string;
  /** "30 mL"; empty when not measured. */
  volume: string;
  container: string;
  method: string;
}

/** The scan done for one imaging order (an ImagingStudy). */
export interface LabScan {
  id: string;
  startedAt: string;
  /** The modality's name ("Ultrasound"). */
  modality: string;
  bodyPart: string;
  /** Contrast or preparation used; empty when none. */
  contrast: string;
  note: string;
}

/** The imaging modalities the clinic offers (DICOM codes), with the name shown. */
export const MODALITIES = [
  { code: "US", name: "Ultrasound" },
  { code: "CT", name: "CT" },
  { code: "DX", name: "X-ray" },
  { code: "MR", name: "MRI" },
] as const;
export type ModalityCode = (typeof MODALITIES)[number]["code"];
export const modalityName = (code: string): string => MODALITIES.find((item) => item.code === code)?.name ?? code;
/** The modality a test usually needs, from its name (the technician can change it). FibroScan is an ultrasound technique. */
export const modalityFor = (test: string): ModalityCode =>
  /\bct\b|computed tomograph/i.test(test) ? "CT" : /\bmri\b|magnetic/i.test(test) ? "MR" : /x-?ray|radiograph/i.test(test) ? "DX" : "US";

/** One measured value of the test, with the range it was judged against. */
export interface LabResultValue {
  id: string;
  analyte: string;
  value: string;
  unit: string;
  /** H or L (outside the range), A (an abnormal answer), "" when normal or without a range. */
  flag: "" | "H" | "L" | "A";
  range: string;
}

export interface LabReport {
  id: string;
  status: "preliminary" | "final";
  conclusion: string;
  issuedAt: string;
  by: string;
}

/** Everything about one order: the order, its sample (pathology) or scan (radiology), its values and its report. */
export interface LabWork {
  order: LabOrder;
  /** Which desk the order belongs to. */
  discipline: "pathology" | "radiology";
  sample: LabSample | null;
  scan: LabScan | null;
  results: LabResultValue[];
  remark: string;
  report: LabReport | null;
  /** The values to enter: from the test's definition, else the built-in list. */
  analytes: LabAnalyte[];
  /** How to take the sample, from the test's definition; null when there is none. */
  guide: LabSampleGuide | null;
  /** The test's definition; null when the order has no code or the clinic has no definition for it. */
  definition: LabDefinition | null;
}

export const RecordSampleSchema = z.object({
  orderId: z.string().min(1).max(64),
  /** A date and time with its offset; empty means now. */
  collectedAt: z.string().max(40).default(""),
  type: z.string().trim().min(1, "validation.required").max(100),
  note: z.string().trim().max(300).default(""),
  /** Millilitres actually taken; empty when not measured. */
  volume: z
    .string()
    .trim()
    .max(10)
    .refine((value) => value === "" || (Number.isFinite(Number(value)) && Number(value) > 0 && Number(value) <= 1000), "validation.invalidType")
    .default(""),
  /** The tube used, as typed or pre-filled from the definition. */
  container: z.string().trim().max(200).default(""),
  /** How it was taken (Venipuncture...). */
  method: z.string().trim().max(100).default(""),
});
export type RecordSampleInput = z.infer<typeof RecordSampleSchema>;

export const RecordScanSchema = z.object({
  orderId: z.string().min(1).max(64),
  /** A date and time with its offset; empty means now. */
  startedAt: z.string().max(40).default(""),
  modality: z.enum(["US", "CT", "DX", "MR"]),
  bodyPart: z.string().trim().min(1, "validation.required").max(100),
  contrast: z.string().trim().max(200).default(""),
  note: z.string().trim().max(300).default(""),
});
export type RecordScanInput = z.infer<typeof RecordScanSchema>;

export const SaveResultsSchema = z
  .object({
    orderId: z.string().min(1).max(64),
    /** The typed value of each analyte, by the analyte's name. */
    values: z.record(z.string().max(100), z.string().trim().max(200)),
    remark: z.string().trim().max(500).default(""),
  })
  .refine((value) => Object.values(value.values).some((typed) => typed.length > 0), { path: ["values"], message: "validation.required" });
export type SaveResultsInput = z.infer<typeof SaveResultsSchema>;

export const ReleaseReportSchema = z.object({
  orderId: z.string().min(1).max(64),
  conclusion: z.string().trim().max(2000).default(""),
  /** True releases the final report; false releases it as preliminary. */
  final: z.boolean(),
});
export type ReleaseReportInput = z.infer<typeof ReleaseReportSchema>;
