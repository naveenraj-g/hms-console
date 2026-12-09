import "server-only";

import {
  buildCondition,
  buildFindings,
  buildHabits,
  buildMedicationRequest,
  buildNote,
  buildServiceRequest,
  buildVitals,
  clinicDay,
  emptyChart,
  type Chart,
  type ChartPatient,
  type Stamp,
  type Visit,
  type VisitStatus,
} from "../../entities/chart";

/**
 * DEMO DATA: invented outpatient visits (today, the days before and after) and an invented ward round. The patients are invented too, so that
 * no made-up diagnosis or prescription ever sits next to a real person's name. Replace with gateway reads
 * (the doctor's Appointments and Encounters and what hangs on them) when the operations exist.
 */
export const DEMO_DOCTOR = "Dr. Arjun Menon";

const patient = (n: number, name: string, gender: ChartPatient["gender"], age: number, allergies: string[] = []): ChartPatient => ({ id: `demo-patient-${n}`, name, gender, age, allergies });

const HOUR = 3_600_000;

const stampFor = (visit: { id: string; patient: ChartPatient }, key: string, at: string): Stamp => ({ id: `${visit.id}-${key}`, at, patient: visit.patient, encounterId: visit.id, doctor: DEMO_DOCTOR });

function filledChart(visit: { id: string; patient: ChartPatient }, status: VisitStatus, at: string): Chart {
  const stamp = (key: string) => stampFor(visit, key, at);
  return {
    status,
    note: buildNote(
      stamp("note"),
      { subjective: "Burning pain in the upper abdomen for two weeks, worse after meals.", objective: "Mild epigastric tenderness. No organomegaly.", assessment: "Likely acid peptic disease.", plan: "Acid suppression for four weeks, review after tests." },
      status === "finished" ? "completed" : "in-progress",
    ),
    observations: [
      ...buildVitals(stamp("vitals"), { systolic: 128, diastolic: 82, pulse: 78, temperature: 98.4, spo2: 98, weight: 68 }),
      ...buildFindings(stamp("findings"), [
        { name: "Epigastric tenderness", presence: "present", note: "Mild" },
        { name: "Jaundice", presence: "absent", note: "" },
      ]),
      ...buildHabits(stamp("habits"), { alcohol: { answer: "occasional", note: "" }, smoking: { answer: "never", note: "" } }),
    ],
    conditions: [buildCondition(stamp("dx"), { name: "Gastritis", code: "K29.70" }, "provisional")],
    serviceRequests: [buildServiceRequest(stamp("order"), { name: "Complete blood count", category: "laboratory" }, "routine", "")],
    medicationRequests: [buildMedicationRequest(stamp("rx"), "outpatient", { name: "Pantoprazole 40 mg tablet", dose: "1 tablet", frequency: "OD", route: "oral", food: "before", days: 28 })],
  };
}

const DAY = 24 * HOUR;

/** Today at the clinic. */
export const getClinicToday = (now = Date.now()) => clinicDay(now);

export function getOutpatientVisits(now = Date.now()): Visit[] {
  // Days are counted from today, so the demo always has a past, a today and an upcoming list.
  const rows: [number, string, string, ChartPatient, string, Visit["visitType"], VisitStatus][] = [
    [0, "09:00", "1", patient(1, "Ramesh Kumar", "male", 46), "Burning stomach pain", "ROUTINE", "finished"],
    [0, "09:20", "2", patient(2, "Lakshmi Devi", "female", 58, ["Penicillin"]), "Review of liver reports", "FOLLOWUP", "finished"],
    [0, "09:40", "3", patient(3, "Imran Sheikh", "male", 33), "Loose stools for three days", "ROUTINE", "in-progress"],
    [0, "10:00", "4", patient(4, "Priya Sharma", "female", 29), "Bloating and constipation", "ROUTINE", "arrived"],
    [0, "10:20", "5", patient(5, "Joseph Mathew", "male", 64, ["Sulfa drugs"]), "Yellow discolouration of eyes", "ROUTINE", "arrived"],
    [0, "10:40", "6", patient(6, "Anitha R", "female", 41), "Annual health check", "CHECKUP", "planned"],
    [0, "11:00", "7", patient(7, "Selvam Raj", "male", 52), "Pain under the right ribs", "ROUTINE", "planned"],
    [0, "11:20", "8", patient(8, "Fathima Begum", "female", 37), "Follow-up after endoscopy", "FOLLOWUP", "planned"],
    [1, "09:00", "next-1", patient(21, "Karthik V", "male", 38), "Heartburn at night", "ROUTINE", "planned"],
    [1, "09:20", "next-2", patient(22, "Meena Iyer", "female", 61), "Fatty liver review", "FOLLOWUP", "planned"],
    [3, "10:00", "next-3", patient(23, "Abdul Rahman", "male", 57), "Review after colonoscopy", "FOLLOWUP", "planned"],
    [-1, "10:00", "past-1", patient(24, "Geetha Krishnan", "female", 50), "Upper abdominal pain", "ROUTINE", "finished"],
    [-1, "10:40", "past-2", patient(25, "Vijay Anand", "male", 44), "Acidity", "FOLLOWUP", "finished"],
    [-4, "11:00", "past-3", patient(26, "Rosy D'Souza", "female", 35), "Nausea after meals", "ROUTINE", "finished"],
  ];
  return rows.map(([offset, time, key, who, reason, visitType, status]) => {
    const base = { id: `demo-op-${key}`, patient: who };
    const start = new Date(`${clinicDay(now + offset * DAY)}T${time}:00+05:30`).toISOString();
    return { ...base, kind: "outpatient", start, reason, visitType, chart: status === "finished" ? filledChart(base, status, start) : emptyChart(status) };
  });
}

export function getInpatientVisits(now = Date.now()): Visit[] {
  const rows: [number, ChartPatient, string, string, string, { name: string; code: string }, string][] = [
    [74, patient(11, "Murugan S", "male", 49), "Intensive Care Unit", "ICU-01", "Upper GI bleed", { name: "Gastrointestinal haemorrhage", code: "K92.2" }, "Pantoprazole 40 mg injection"],
    [50, patient(12, "Saroja Ammal", "female", 67, ["Penicillin"]), "Female General Ward", "GWF-02", "Acute pancreatitis", { name: "Acute pancreatitis", code: "K85.90" }, "Ringer lactate 500 ml"],
    [28, patient(13, "Prakash Rao", "male", 55), "Semi-private Ward", "SPW-01", "Cirrhosis with ascites", { name: "Cirrhosis of liver", code: "K74.60" }, "Lactulose syrup"],
    [9, patient(14, "Mary Thomas", "female", 44), "Private Rooms", "PVT-01", "Gallstones for surgery", { name: "Gallstones", code: "K80.20" }, "Ceftriaxone 1 g injection"],
  ];
  return rows.map(([hoursAgo, who, ward, bed, reason, diagnosis, drug], index) => {
    const base = { id: `demo-ip-${index + 1}`, patient: who };
    const start = new Date(now - hoursAgo * HOUR).toISOString();
    const stamp = (key: string) => stampFor(base, key, start);
    return {
      ...base,
      kind: "inpatient",
      start,
      reason,
      ward,
      bed,
      chart: {
        ...emptyChart("in-progress"),
        observations: buildVitals(stamp("vitals"), { systolic: 112 + index * 6, diastolic: 74 + index * 2, pulse: 96 - index * 5, temperature: 99.1, spo2: 96 }),
        conditions: [buildCondition(stamp("dx"), diagnosis, "confirmed")],
        serviceRequests: [buildServiceRequest(stamp("order"), { name: "Complete blood count", category: "laboratory" }, "urgent", "")],
        medicationRequests: [buildMedicationRequest(stamp("rx"), "inpatient", { name: drug, dose: "1 dose", frequency: "BD", route: drug.includes("syrup") ? "oral" : "iv", food: "", days: null })],
      },
    };
  });
}
