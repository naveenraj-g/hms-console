/**
 * DEMO TEST MASTER: what each test needs and measures. The reference ranges are typical adult values and must be
 * replaced with the laboratory's own. A test not listed here takes one free-text result.
 */
export type SpecimenType = "edta" | "serum" | "fluoride" | "stool" | "other";

export interface Analyte {
  name: string;
  unit?: string;
  /** Low and high of the reference range; `female` overrides it for women. */
  range?: [number, number];
  female?: [number, number];
  /** Answers to choose from; the second and later ones are abnormal. */
  choices?: string[];
}

export interface TestDefinition {
  specimen: SpecimenType;
  analytes: Analyte[];
}

const NEGATIVE_POSITIVE = ["Negative", "Positive"];

const TESTS: Record<string, TestDefinition> = {
  "Complete blood count": {
    specimen: "edta",
    analytes: [
      { name: "Haemoglobin", unit: "g/dL", range: [13, 17], female: [12, 15] },
      { name: "Total WBC count", unit: "10^3/µL", range: [4, 11] },
      { name: "Platelet count", unit: "10^3/µL", range: [150, 410] },
      {
        name: "Packed cell volume",
        unit: "%",
        range: [40, 50],
        female: [36, 46],
      },
    ],
  },
  "Liver function test": {
    specimen: "serum",
    analytes: [
      { name: "Bilirubin, total", unit: "mg/dL", range: [0.3, 1.2] },
      { name: "Bilirubin, direct", unit: "mg/dL", range: [0, 0.3] },
      { name: "AST (SGOT)", unit: "U/L", range: [0, 40] },
      { name: "ALT (SGPT)", unit: "U/L", range: [0, 41] },
      { name: "Alkaline phosphatase", unit: "U/L", range: [40, 129] },
      { name: "Albumin", unit: "g/dL", range: [3.5, 5.2] },
    ],
  },
  "Renal function test": {
    specimen: "serum",
    analytes: [
      { name: "Urea", unit: "mg/dL", range: [15, 45] },
      {
        name: "Creatinine",
        unit: "mg/dL",
        range: [0.7, 1.3],
        female: [0.6, 1.1],
      },
      { name: "Sodium", unit: "mmol/L", range: [135, 145] },
      { name: "Potassium", unit: "mmol/L", range: [3.5, 5.1] },
    ],
  },
  "Serum amylase and lipase": {
    specimen: "serum",
    analytes: [
      { name: "Amylase", unit: "U/L", range: [28, 100] },
      { name: "Lipase", unit: "U/L", range: [13, 60] },
    ],
  },
  "Fasting blood glucose": {
    specimen: "fluoride",
    analytes: [{ name: "Glucose, fasting", unit: "mg/dL", range: [70, 100] }],
  },
  "Hepatitis B surface antigen": {
    specimen: "serum",
    analytes: [{ name: "HBsAg", choices: NEGATIVE_POSITIVE }],
  },
  "Stool routine examination": {
    specimen: "stool",
    analytes: [{ name: "Appearance" }, { name: "Occult blood", choices: NEGATIVE_POSITIVE }, { name: "Ova and cysts" }],
  },
};

/** What a sample of each kind is kept in (written on the record, so it is plain English like the test names). */
export const containerOf = (type: SpecimenType) =>
  ({
    edta: "EDTA tube (lavender cap)",
    serum: "Plain or gel tube (red or yellow cap)",
    fluoride: "Fluoride tube (grey cap)",
    stool: "Stool container",
    other: "Sample container",
  })[type];

/** Body part of a scan, taken from the test name when it names one. */
export const bodyPartOf = (name: string) =>
  /abdomen|abdominal/i.test(name)
    ? "Abdomen"
    : /chest|thorax/i.test(name)
      ? "Chest"
      : /liver|fibroscan|hepat/i.test(name)
        ? "Liver"
        : /pelvi/i.test(name)
          ? "Pelvis"
          : /head|brain/i.test(name)
            ? "Head"
            : "";

/** The parts of the body a radiologist usually comments on, by what was scanned. Empty rows are left out of the report. */
export const regionsFor = (bodyPart: string): string[] => {
  const part = bodyPart.toLowerCase();
  if (/abdomen|liver|hepat|pelvi/.test(part)) return ["Liver", "Gall bladder and bile ducts", "Pancreas", "Spleen", "Kidneys", "Free fluid"];
  if (/chest|thorax|lung/.test(part)) return ["Lungs", "Pleura", "Heart and mediastinum", "Bones"];
  return ["Findings"];
};

export const testDefinition = (name: string): TestDefinition => TESTS[name] ?? { specimen: "other", analytes: [{ name: "Result" }] };

/** DICOM modality of a scan: ultrasound, CT, MR, plain X-ray, or other. */
export const modalityOf = (name: string) =>
  /ultrasound|fibroscan|doppler/i.test(name) ? "US" : /\bct\b/i.test(name) ? "CT" : /\bmri?\b/i.test(name) ? "MR" : /x-?ray/i.test(name) ? "DX" : "OT";

/** The modality as a word, for the technique line of a report (written on the record, so plain English). */
export const MODALITY_NAMES: Record<string, string> = { US: "Ultrasound", CT: "CT", MR: "MRI", DX: "X-ray", OT: "Imaging" };
