import "server-only";

import type { ServiceRequest } from "@/modules/shared/entities/diagnostics/fhir";
import type { DiagnosticPatient, LabOrder } from "@/modules/shared/entities/diagnostics/order";
import { buildReading, buildReport, buildResults, buildSpecimen, buildStudy, buildTask, withTaskStatus, type LabSeed } from "../../entities/bench";

/**
 * DEMO DATA: invented orders, some already worked on. The patients and the order ids of the first rows match the
 * doctor's sample charts, so a report released here also shows there. Replace with gateway reads.
 */
const patient = (n: number, name: string, gender: DiagnosticPatient["gender"], age: number): DiagnosticPatient => ({ id: `demo-patient-${n}`, name, gender, age });

const RAMESH = patient(1, "Ramesh Kumar", "male", 46);
const LAKSHMI = patient(2, "Lakshmi Devi", "female", 58);
const MURUGAN = patient(11, "Murugan S", "male", 49);
const SAROJA = patient(12, "Saroja Ammal", "female", 67);
const PRAKASH = patient(13, "Prakash Rao", "male", 55);
const MARY = patient(14, "Mary Thomas", "female", 44);
const SURESH = patient(31, "Suresh Babu", "male", 60);

const HOUR = 3_600_000;

export function getLabSeed(now = Date.now()): LabSeed {
  const at = (hoursAgo: number) => new Date(now - hoursAgo * HOUR).toISOString();
  const order = (
    id: string,
    who: DiagnosticPatient,
    source: LabOrder["source"],
    test: string,
    category: "laboratory" | "imaging",
    priority: ServiceRequest["priority"],
    hoursAgo: number,
    note = "",
  ): LabOrder => ({
    patient: who,
    source,
    request: {
      resourceType: "ServiceRequest",
      id,
      status: "active",
      intent: "order",
      priority,
      category: [{ text: category }],
      code: { text: test },
      subject: { reference: `Patient/${who.id}`, display: who.name },
      encounter: { reference: `Encounter/${id.replace(/-order.*$/, "")}` },
      authoredOn: at(hoursAgo),
      requester: {
        reference: "Practitioner/demo-pract-1",
        display: "Dr. Arjun Menon",
      },
      ...(note ? { note: [{ text: note }] } : {}),
    },
  });

  const prakashLft = order("demo-ip-3-order-lft", PRAKASH, "inpatient", "Liver function test", "laboratory", "urgent", 5);
  const prakashRft = order("demo-ip-3-order-rft", PRAKASH, "inpatient", "Renal function test", "laboratory", "routine", 5);
  const sarojaCt = order("demo-ip-2-order-ct", SAROJA, "inpatient", "CT abdomen", "imaging", "urgent", 20, "Look for necrosis");
  const sureshLft = order("demo-lab-1", SURESH, "outpatient", "Liver function test", "laboratory", "routine", 30);
  const sureshScan = order("demo-lab-2", SURESH, "outpatient", "Ultrasound abdomen", "imaging", "routine", 30);

  const orders = [
    order("demo-ip-1-order", MURUGAN, "inpatient", "Complete blood count", "laboratory", "stat", 3),
    order("demo-ip-2-order", SAROJA, "inpatient", "Complete blood count", "laboratory", "urgent", 6),
    order("demo-ip-3-order", PRAKASH, "inpatient", "Complete blood count", "laboratory", "urgent", 6),
    prakashLft,
    prakashRft,
    order("demo-ip-4-order", MARY, "inpatient", "Complete blood count", "laboratory", "routine", 8),
    order("demo-op-1-order", RAMESH, "outpatient", "Complete blood count", "laboratory", "routine", 2),
    order("demo-op-2-order", LAKSHMI, "outpatient", "Complete blood count", "laboratory", "routine", 2),
    order("demo-ip-1-order-xray", MURUGAN, "inpatient", "X-ray chest", "imaging", "urgent", 3),
    sarojaCt,
    order("demo-ip-3-order-us", PRAKASH, "inpatient", "Ultrasound abdomen", "imaging", "routine", 5, "Quantify ascites"),
    sureshLft,
    sureshScan,
  ];

  // Prakash's two serum tests share one sample, already collected.
  const serum = buildSpecimen(
    {
      id: "demo-spec-1",
      accession: "S-10231",
      type: "serum",
      collectedAt: at(4),
      collector: "Meena, phlebotomist",
      volume: "5",
      note: "",
    },
    [prakashLft, prakashRft],
  );
  const ct = buildStudy(
    {
      id: "demo-study-1",
      accession: "R-5012",
      modality: "CT",
      bodyPart: "Abdomen",
      startedAt: at(18),
      technologist: "Ravi, technologist",
      series: "3",
      images: "240",
      note: "",
    },
    sarojaCt,
  );

  const sureshSerum = buildSpecimen(
    {
      id: "demo-spec-2",
      accession: "S-10188",
      type: "serum",
      collectedAt: at(28),
      collector: "Meena, phlebotomist",
      volume: "5",
      note: "",
    },
    [sureshLft],
  );
  const sureshResults = buildResults("demo-result-1", at(27), sureshLft, sureshSerum, {
    "Bilirubin, total": "1.8",
    "Bilirubin, direct": "0.6",
    "AST (SGOT)": "72",
    "ALT (SGPT)": "88",
    "Alkaline phosphatase": "118",
    Albumin: "3.6",
  });
  const sureshStudy = buildStudy(
    {
      id: "demo-study-2",
      accession: "R-4988",
      modality: "US",
      bodyPart: "Abdomen",
      startedAt: at(27),
      technologist: "Ravi, technologist",
      series: "1",
      images: "32",
      note: "",
    },
    sureshScan,
  );
  const sureshFindings = buildReading("demo-result-2", at(26), sureshScan, "Ultrasound abdomen, 1 series, 32 images", [
    { region: "Liver", text: "Mildly enlarged with increased echogenicity. No focal lesion.", abnormal: true },
    { region: "Gall bladder and bile ducts", text: "Normal.", abnormal: false },
    { region: "Free fluid", text: "None.", abnormal: false },
  ]);

  /** A Task already taken on and under way, for orders that have a sample or a scan. */
  const inProgress = (order: LabOrder, hoursAgo: number, owner = "Meena, phlebotomist") =>
    withTaskStatus(buildTask({ id: `demo-task-${order.request.id}`, at: at(hoursAgo), owner, status: "accepted" }, order), "in-progress", at(hoursAgo));

  return {
    orders,
    work: {
      [prakashLft.request.id]: { task: inProgress(prakashLft, 5), specimen: serum },
      [prakashRft.request.id]: { task: inProgress(prakashRft, 5), specimen: serum },
      [sarojaCt.request.id]: { task: inProgress(sarojaCt, 19, "Ravi, technologist"), study: ct },
      [sureshLft.request.id]: { task: inProgress(sureshLft, 29), specimen: sureshSerum, results: sureshResults },
      [sureshScan.request.id]: { task: inProgress(sureshScan, 28, "Ravi, technologist"), study: sureshStudy, results: sureshFindings },
    },
    released: [
      buildReport({
        id: "demo-report-1",
        at: at(25),
        discipline: "pathology",
        tests: [{ order: sureshLft, results: sureshResults, specimen: sureshSerum }],
        conclusion: "Raised transaminases and bilirubin. Correlate with ultrasound.",
        reportedBy: "Dr. Anitha, pathologist",
      }),
      buildReport({
        id: "demo-report-2",
        at: at(24),
        discipline: "radiology",
        tests: [{ order: sureshScan, results: sureshFindings, study: sureshStudy }],
        conclusion: "Mild hepatomegaly with fatty change.",
        reportedBy: "Dr. Karthik, radiologist",
      }),
    ],
  };
}
