import type { DiagnosticReport, ImagingStudy, LabTask, ResultObservation, Specimen } from "@/modules/shared/entities/diagnostics/fhir";
import {
  AMENDMENT_REASON_URL,
  testName,
  type DiagnosticPatient,
  type Discipline,
  type LabOrder,
  type ReleasedReport,
  type Work,
} from "@/modules/shared/entities/diagnostics/order";
import { containerOf, testDefinition, type Analyte, type SpecimenType } from "./tests";

const subject = (patient: DiagnosticPatient) => ({
  reference: `Patient/${patient.id}`,
  display: patient.name,
});
const orderRef = (order: LabOrder) => ({
  reference: `ServiceRequest/${order.request.id}`,
  display: testName(order),
});

/** The laboratory accepting an order (or declining it, with the reason). */
export const buildTask = (input: { id: string; at: string; owner: string; status: "accepted" | "rejected"; reason?: string }, order: LabOrder): LabTask => ({
  resourceType: "Task",
  id: input.id,
  status: input.status,
  intent: "order",
  focus: orderRef(order),
  for: subject(order.patient),
  owner: { display: input.owner.trim() },
  authoredOn: input.at,
  lastModified: input.at,
  ...(input.reason?.trim() ? { statusReason: { text: input.reason.trim() } } : {}),
});

export const withTaskStatus = (task: LabTask | undefined, status: LabTask["status"], at: string): LabTask | undefined => (task ? { ...task, status, lastModified: at } : task);

/** Why a sample can be refused. The text goes on the record, so it is plain English like the test names. */
export const REJECTION_REASONS = {
  haemolysed: "Haemolysed",
  clotted: "Clotted",
  insufficient: "Not enough sample",
  wrongTube: "Wrong tube",
  unlabelled: "Not labelled",
  other: "Other",
} as const;
export type RejectionReason = keyof typeof REJECTION_REASONS;

/** What the technician enters when taking a sample. */
export interface SampleInput {
  id: string;
  accession: string;
  type: SpecimenType;
  /** When it was taken (ISO). */
  collectedAt: string;
  collector: string;
  /** Millilitres; empty when not measured. */
  volume: string;
  note: string;
}

/** One sample can serve several tests of the same patient. */
export const buildSpecimen = (input: SampleInput, orders: LabOrder[]): Specimen => ({
  resourceType: "Specimen",
  id: input.id,
  status: "available",
  accessionIdentifier: { value: input.accession.trim() },
  type: { text: input.type },
  subject: subject(orders[0].patient),
  request: orders.map(orderRef),
  container: [{ type: { text: containerOf(input.type) } }],
  collection: {
    collectedDateTime: input.collectedAt,
    collector: { display: input.collector.trim() },
    ...(input.volume ? { quantity: { value: Number(input.volume), unit: "mL" as const } } : {}),
  },
  ...(input.note.trim() ? { note: [{ text: input.note.trim() }] } : {}),
});

/** What the technician enters when a scan is done. */
export interface ScanInput {
  id: string;
  accession: string;
  modality: string;
  bodyPart: string;
  startedAt: string;
  technologist: string;
  series: string;
  images: string;
  /** Contrast was given. */
  contrast?: boolean;
  note: string;
}

export const buildStudy = (input: ScanInput, order: LabOrder): ImagingStudy => {
  const modality = {
    system: "http://dicom.nema.org/resources/ontology/DCM" as const,
    code: input.modality,
  };
  const series = Number(input.series) || 1;
  return {
    resourceType: "ImagingStudy",
    id: input.id,
    status: "available",
    identifier: [{ value: input.accession.trim() }],
    modality: [modality],
    subject: subject(order.patient),
    basedOn: [orderRef(order)],
    started: input.startedAt,
    description: input.contrast ? `${testName(order)} (contrast given)` : testName(order),
    numberOfSeries: series,
    ...(input.images ? { numberOfInstances: Number(input.images) } : {}),
    series: [
      {
        uid: `${input.id}.1`,
        number: 1,
        modality,
        bodySite: { display: input.bodyPart.trim() },
        performer: [{ actor: { display: input.technologist.trim() } }],
      },
    ],
    ...(input.note.trim() ? { note: [{ text: input.note.trim() }] } : {}),
  };
};

export const rangeFor = (analyte: Analyte, gender: DiagnosticPatient["gender"]) => (gender === "female" && analyte.female) || analyte.range;

/** H or L outside the reference range, A for an abnormal choice, nothing when normal or without a range. */
export function flagFor(analyte: Analyte, gender: DiagnosticPatient["gender"], value: string): "H" | "L" | "A" | null {
  if (!value) return null;
  if (analyte.choices) return value === analyte.choices[0] ? null : "A";
  const range = rangeFor(analyte, gender);
  if (!range) return null;
  const number = Number(value);
  return number < range[0] ? "L" : number > range[1] ? "H" : null;
}

const observation = (id: string, at: string, order: LabOrder, code: string, specimen?: Specimen): Omit<ResultObservation, "valueString" | "valueQuantity"> => ({
  resourceType: "Observation",
  id,
  status: "final",
  category: [
    {
      coding: [
        {
          system: "http://terminology.hl7.org/CodeSystem/observation-category",
          code: order.request.category[0]?.text === "imaging" ? "imaging" : "laboratory",
        },
      ],
    },
  ],
  code: { text: code },
  subject: subject(order.patient),
  basedOn: [orderRef(order)],
  ...(specimen ? { specimen: { reference: `Specimen/${specimen.id}` } } : {}),
  effectiveDateTime: at,
});

/** The values typed for a laboratory test, one Observation each. */
export function buildResults(
  id: string,
  at: string,
  order: LabOrder,
  specimen: Specimen | undefined,
  values: Record<string, string>,
  extras: { remark?: string; analyser?: string } = {},
): ResultObservation[] {
  const remark = extras.remark ?? "";
  const analyser = extras.analyser?.trim();
  const results = testDefinition(testName(order)).analytes.flatMap((analyte, index) => {
    const typed = values[analyte.name]?.trim() ?? "";
    if (!typed) return [];
    const range = rangeFor(analyte, order.patient.gender);
    const flag = flagFor(analyte, order.patient.gender, typed);
    return [
      {
        ...observation(`${id}-${index}`, at, order, analyte.name, specimen),
        ...(analyte.unit ? { valueQuantity: { value: Number(typed), unit: analyte.unit } } : { valueString: typed }),
        ...(analyser ? { device: { display: analyser } } : {}),
        ...(range
          ? {
              referenceRange: [{ low: { value: range[0] }, high: { value: range[1] } }],
            }
          : {}),
        ...(flag
          ? {
              interpretation: [
                {
                  coding: [
                    {
                      system: "http://terminology.hl7.org/CodeSystem/v3-ObservationInterpretation",
                      code: flag,
                    },
                  ],
                },
              ],
            }
          : {}),
      },
    ];
  });
  // The remark belongs to the test, so it sits on its first value.
  if (remark.trim() && results[0]) results[0] = { ...results[0], note: [{ text: remark.trim() }] };
  return results;
}

/** One thing the radiologist saw (or the technique used). Empty text is left out. */
export interface FindingRow {
  region: string;
  text: string;
  abnormal: boolean;
}

export const TECHNIQUE = "Technique";

/** What the radiologist writes after reading a scan: the technique, then one Observation per finding. */
export function buildReading(id: string, at: string, order: LabOrder, technique: string, findings: FindingRow[]): ResultObservation[] {
  const rows = [...(technique.trim() ? [{ region: TECHNIQUE, text: technique, abnormal: false }] : []), ...findings.filter((row) => row.text.trim() && row.region.trim())];
  return rows.map((row, index) => ({
    ...observation(`${id}-${index}`, at, order, row.region.trim(), undefined),
    valueString: row.text.trim(),
    ...(row.abnormal ? { interpretation: [{ coding: [{ system: "http://terminology.hl7.org/CodeSystem/v3-ObservationInterpretation", code: "A" }] }] } : {}),
  }));
}

export interface ReportInput {
  id: string;
  at: string;
  discipline: Discipline;
  tests: {
    order: LabOrder;
    results: ResultObservation[];
    specimen?: Specimen;
    study?: ImagingStudy;
  }[];
  conclusion: string;
  reportedBy: string;
  /** Released early; to be finalised later. */
  preliminary?: boolean;
  file?: { name: string; type: string; size: number; fileId?: string };
}

/** One DiagnosticReport covering one or several orders of the same patient. */
export function buildReport({ id, at, discipline, tests, conclusion, reportedBy, preliminary, file }: ReportInput): ReleasedReport {
  const patient = tests[0].order.patient;
  const unique = (refs: string[]) => [...new Set(refs)].map((reference) => ({ reference }));
  const specimens = tests.flatMap((test) => (test.specimen ? [`Specimen/${test.specimen.id}`] : []));
  const studies = tests.flatMap((test) => (test.study ? [`ImagingStudy/${test.study.id}`] : []));
  const report: DiagnosticReport = {
    resourceType: "DiagnosticReport",
    id,
    status: preliminary ? "preliminary" : "final",
    category: [
      {
        coding: [
          {
            system: "http://terminology.hl7.org/CodeSystem/v2-0074",
            code: discipline === "radiology" ? "RAD" : "LAB",
          },
        ],
      },
    ],
    code: { text: tests.map((test) => testName(test.order)).join(", ") },
    subject: subject(patient),
    basedOn: tests.map((test) => orderRef(test.order)),
    ...(specimens.length ? { specimen: unique(specimens) } : {}),
    ...(studies.length ? { imagingStudy: unique(studies) } : {}),
    result: tests.flatMap((test) => test.results.map((result) => ({ reference: `Observation/${result.id}` }))),
    effectiveDateTime: at,
    issued: at,
    performer: [{ display: reportedBy.trim() }],
    conclusion: conclusion.trim(),
    ...(file
      ? {
          presentedForm: [
            {
              title: file.name,
              contentType: file.type,
              size: file.size,
              ...(file.fileId ? { fileId: file.fileId } : {}),
            },
          ],
        }
      : {}),
  };
  return {
    report,
    patient,
    discipline,
    tests: tests.map((test) => ({
      orderId: test.order.request.id,
      name: testName(test.order),
      results: test.results,
    })),
  };
}

/**
 * A correction of a released report: a NEW report that replaces it. The earlier one stays on record, so the history of
 * what the doctor was told is never lost.
 */
export function buildAmendment(
  earlier: ReleasedReport,
  change: {
    id: string;
    at: string;
    conclusion: string;
    reason?: string;
    reportedBy: string;
    file?: { name: string; type: string; size: number; fileId?: string };
  },
): ReleasedReport {
  const { file, id, at, conclusion, reason, reportedBy } = change;
  return {
    ...earlier,
    report: {
      ...earlier.report,
      id,
      // Finalising a preliminary report is not a correction.
      status: earlier.report.status === "preliminary" ? "final" : "amended",
      issued: at,
      conclusion: conclusion.trim(),
      performer: [{ display: reportedBy.trim() }],
      relatesTo: [
        {
          code: "replaces",
          target: { reference: `DiagnosticReport/${earlier.report.id}` },
        },
      ],
      extension: reason?.trim() ? [{ url: AMENDMENT_REASON_URL, valueString: reason.trim() }] : [],
      ...(file
        ? {
            presentedForm: [
              {
                title: file.name,
                contentType: file.type,
                size: file.size,
                ...(file.fileId ? { fileId: file.fileId } : {}),
              },
            ],
          }
        : {}),
    },
  };
}

/** What the laboratory screens are given to start from. */
export interface LabSeed {
  orders: LabOrder[];
  work: Record<string, Work>;
  released: ReleasedReport[];
}
