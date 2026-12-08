import type { CodeableConcept, DayOfWeek, Location, Practitioner, PractitionerRole, Schedule } from "../../entities/booking/fhir";

/**
 * SAMPLE DATA for demonstrating appointment booking: invented doctors and places, as FHIR R4 resources. Nothing here
 * is read from or written to the FHIR server. Replace this folder with gateway reads when the booking operations exist.
 */

const SNOMED = "http://snomed.info/sct";
const concept = (text: string, code?: string): CodeableConcept => (code ? { coding: [{ system: SNOMED, code, display: text }], text } : { text });

export const LOCATIONS: Location[] = [
  { resourceType: "Location", id: "demo-room-1", status: "active", name: "Consulting room 1, ground floor" },
  { resourceType: "Location", id: "demo-room-2", status: "active", name: "Consulting room 2, ground floor" },
  { resourceType: "Location", id: "demo-room-3", status: "active", name: "Consulting room 3, first floor" },
  { resourceType: "Location", id: "demo-endoscopy", status: "active", name: "Endoscopy suite, first floor" },
  { resourceType: "Location", id: "demo-imaging", status: "active", name: "Imaging centre, basement" },
];

const WEEKDAYS: DayOfWeek[] = ["mon", "tue", "wed", "thu", "fri"];
const MON_SAT: DayOfWeek[] = [...WEEKDAYS, "sat"];

interface Sample {
  key: string;
  given: string;
  family: string;
  gender: "male" | "female";
  degrees: string;
  since: number;
  languages: string[];
  specialty: CodeableConcept;
  category: "Medical" | "Surgical" | "Diagnostics";
  location: string;
  hours: [days: DayOfWeek[], from: string, to: string][];
  slotMinutes: number;
}

const SAMPLES: Sample[] = [
  { key: "arvind", given: "Arvind", family: "Raman", gender: "male", degrees: "MBBS, MD, DM (Gastroenterology)", since: 2009, languages: ["English", "Tamil"], specialty: concept("Gastroenterology", "394584008"), category: "Medical", location: "demo-room-1", hours: [[MON_SAT, "09:00", "13:00"], [WEEKDAYS, "17:00", "19:30"]], slotMinutes: 30 },
  { key: "meera", given: "Meera", family: "Krishnan", gender: "female", degrees: "MBBS, MD, DM (Hepatology)", since: 2012, languages: ["English", "Tamil", "Hindi"], specialty: concept("Hepatology"), category: "Medical", location: "demo-room-2", hours: [[["mon", "wed", "fri"], "10:00", "15:00"], [["sat"], "09:00", "12:00"]], slotMinutes: 30 },
  { key: "suresh", given: "Suresh", family: "Balaji", gender: "male", degrees: "MBBS, MS, MCh (Surgical gastroenterology)", since: 2006, languages: ["English", "Tamil"], specialty: concept("Surgical gastroenterology"), category: "Surgical", location: "demo-room-3", hours: [[["tue", "thu", "sat"], "11:00", "14:00"], [["tue", "thu"], "16:00", "18:00"]], slotMinutes: 30 },
  { key: "farah", given: "Farah", family: "Siddiqui", gender: "female", degrees: "MBBS, MD, DNB (Gastroenterology)", since: 2015, languages: ["English", "Hindi"], specialty: concept("Endoscopy", "394584008"), category: "Diagnostics", location: "demo-endoscopy", hours: [[MON_SAT, "08:00", "11:00"]], slotMinutes: 45 },
  { key: "joseph", given: "Joseph", family: "Mathew", gender: "male", degrees: "MBBS, MD (General medicine)", since: 2011, languages: ["English", "Tamil", "Malayalam"], specialty: concept("General medicine", "419192003"), category: "Medical", location: "demo-room-1", hours: [[MON_SAT, "14:00", "17:00"], [WEEKDAYS, "18:00", "20:00"]], slotMinutes: 20 },
  { key: "lakshmi", given: "Lakshmi", family: "Narayanan", gender: "female", degrees: "MBBS, DCH, DNB (Paediatrics)", since: 2014, languages: ["English", "Tamil"], specialty: concept("Paediatrics", "394537008"), category: "Medical", location: "demo-room-2", hours: [[["tue", "thu", "sat"], "09:00", "12:00"], [WEEKDAYS, "16:00", "18:00"]], slotMinutes: 20 },
  { key: "vikram", given: "Vikram", family: "Shetty", gender: "male", degrees: "MBBS, MD, DM (Cardiology)", since: 2008, languages: ["English", "Hindi", "Kannada"], specialty: concept("Cardiology", "394579002"), category: "Medical", location: "demo-room-3", hours: [[["mon", "wed", "fri"], "09:30", "13:00"], [["mon", "wed"], "17:00", "19:00"]], slotMinutes: 30 },
  { key: "anitha", given: "Anitha", family: "Selvam", gender: "female", degrees: "MSc, RD (Clinical nutrition)", since: 2018, languages: ["English", "Tamil"], specialty: concept("Nutrition and dietetics"), category: "Medical", location: "demo-room-2", hours: [[WEEKDAYS, "12:00", "16:00"]], slotMinutes: 30 },
  { key: "karthik", given: "Karthik", family: "Iyer", gender: "male", degrees: "MBBS, MD (Radiodiagnosis)", since: 2013, languages: ["English", "Tamil", "Hindi"], specialty: concept("Radiology", "394914008"), category: "Diagnostics", location: "demo-imaging", hours: [[MON_SAT, "09:00", "12:00"], [MON_SAT, "15:00", "18:00"]], slotMinutes: 30 },
];

export const PRACTITIONERS: Practitioner[] = SAMPLES.map((s) => ({
  resourceType: "Practitioner",
  id: `demo-${s.key}`,
  active: true,
  name: [{ prefix: ["Dr."], given: [s.given], family: s.family, text: `Dr. ${s.given} ${s.family}` }],
  gender: s.gender,
  qualification: [{ code: { text: s.degrees }, period: { start: String(s.since) } }],
  communication: s.languages.map((language) => ({ text: language })),
}));

export const PRACTITIONER_ROLES: PractitionerRole[] = SAMPLES.map((s) => ({
  resourceType: "PractitionerRole",
  id: `demo-role-${s.key}`,
  active: true,
  practitioner: { reference: `Practitioner/demo-${s.key}` },
  specialty: [s.specialty],
  location: [{ reference: `Location/${s.location}` }],
  availableTime: s.hours.map(([daysOfWeek, from, to]) => ({ daysOfWeek, availableStartTime: `${from}:00`, availableEndTime: `${to}:00` })),
}));

export const schedules = (start: string, end: string): Schedule[] =>
  SAMPLES.map((s) => ({
    resourceType: "Schedule",
    id: `demo-schedule-${s.key}`,
    active: true,
    serviceCategory: [{ text: s.category }],
    specialty: [s.specialty],
    actor: [{ reference: `PractitionerRole/demo-role-${s.key}` }],
    planningHorizon: { start, end },
  }));

/** Slot length per schedule (FHIR keeps it only as each Slot's start and end). */
export const SLOT_MINUTES: Record<string, number> = Object.fromEntries(SAMPLES.map((s) => [`demo-schedule-${s.key}`, s.slotMinutes]));
