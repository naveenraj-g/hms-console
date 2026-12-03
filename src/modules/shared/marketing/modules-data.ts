/**
 * Catalog of DrGodly HMS modules, grouped by department.
 * Plain data + helpers, no framework imports (safe to use from server or client).
 *
 * `resources` are FHIR R4 resource names. Pages link each one to the HL7 R4 spec.
 */

export type CategoryId =
  | "front-office"
  | "billing"
  | "clinical"
  | "inpatient"
  | "operations"
  | "specialized"
  | "insight";

export interface HmsCategory {
  id: CategoryId;
  name: string;
  blurb: string;
  /** Marker colour, borrowed from blood-collection tube caps. */
  cap: string;
}

export interface HmsModule {
  slug: string;
  name: string;
  category: CategoryId;
  summary: string;
  overview: string;
  covers: string[];
  resources: string[];
  note?: string;
}

export const categories: HmsCategory[] = [
  {
    id: "front-office",
    name: "Patient & front office",
    blurb: "Registration, appointments and feedback: where every visit starts.",
    cap: "#8E7CC3",
  },
  {
    id: "billing",
    name: "Billing & insurance",
    blurb: "Charges, claims and consultant payouts from one set of records.",
    cap: "#D4A017",
  },
  {
    id: "clinical",
    name: "Clinical & diagnostics",
    blurb: "Doctors' notes, labs and imaging tied to the same patient chart.",
    cap: "#C4443B",
  },
  {
    id: "inpatient",
    name: "Pharmacy & inpatient",
    blurb: "Medicines, beds and theatres for admitted patients.",
    cap: "#3F9A5E",
  },
  {
    id: "operations",
    name: "Administration & operations",
    blurb: "Stock, records, equipment and staff behind the wards.",
    cap: "#4A9AD0",
  },
  {
    id: "specialized",
    name: "Specialized care",
    blurb: "Department workflows that don't fit a general template.",
    cap: "#E08A3C",
  },
  {
    id: "insight",
    name: "Insight & support",
    blurb: "Dashboards for leadership and a queue for internal issues.",
    cap: "#7C8A94",
  },
];

export const modules: HmsModule[] = [
  // ── Patient & front office ────────────────────────────────────────────────
  {
    slug: "front-office",
    name: "Front office",
    category: "front-office",
    summary: "Register patients once and start every visit from the same record.",
    overview:
      "Reception creates the patient record, captures coverage details and opens the visit. Every other module reads that record instead of asking for the same details again.",
    covers: [
      "Patient registration with duplicate checks",
      "Visit and encounter creation for OP, IP and emergency",
      "Coverage and referral details captured at the desk",
      "Patient search by name, number or identifier",
    ],
    resources: ["Patient", "RelatedPerson", "Coverage", "Encounter", "Appointment"],
  },
  {
    slug: "online-appointments",
    name: "Online appointments",
    category: "front-office",
    summary: "Publish doctor schedules and let patients book open slots.",
    overview:
      "Clinics define schedules and slot lengths, and patients pick a time that is actually free. Front-office staff see the same queue and can rebook without calls.",
    covers: [
      "Doctor schedules, slot lengths and leave",
      "Booking, rescheduling and cancellation",
      "Live queue for each clinic session",
      "Reminders ahead of the appointment",
    ],
    resources: ["Schedule", "Slot", "Appointment", "Practitioner", "PractitionerRole", "Location"],
  },
  {
    slug: "patient-feedback",
    name: "Patient feedback",
    category: "front-office",
    summary: "Collect responses after a visit and track them by department.",
    overview:
      "Short questionnaires go to patients after consultation or discharge. Responses are stored against the visit so quality teams can see which department a comment is about.",
    covers: [
      "Configurable questionnaires per department",
      "Responses linked to the visit that prompted them",
      "Follow-up tasks for low scores",
      "Trends by department and period",
    ],
    resources: ["Questionnaire", "QuestionnaireResponse", "Communication"],
  },

  // ── Billing & insurance ───────────────────────────────────────────────────
  {
    slug: "op-ip-billing",
    name: "OP / IP billing",
    category: "billing",
    summary: "Bill outpatient, inpatient and emergency care from posted charges.",
    overview:
      "Services ordered anywhere in the hospital post as charges against the patient's account. Billing staff review, package and settle them without retyping line items.",
    covers: [
      "Charge capture from ordered services",
      "Packages, deposits and interim bills for admissions",
      "Self-pay, corporate and insured settlement",
      "Refunds, credit notes and receipts",
    ],
    resources: ["Account", "ChargeItem", "ChargeItemDefinition", "Invoice", "PaymentNotice", "PaymentReconciliation"],
  },
  {
    slug: "insurance",
    name: "Insurance management",
    category: "billing",
    summary: "Check eligibility, request approval and follow claims to settlement.",
    overview:
      "Coverage details live on the patient, so eligibility checks, pre-authorisation and claims start from data that is already there. Billing sees each claim's status next to the bill.",
    covers: [
      "Eligibility checks against the insurer or TPA",
      "Pre-authorisation requests and responses",
      "Claim submission, query handling and resubmission",
      "Settlement tracking against invoices",
    ],
    resources: ["Coverage", "CoverageEligibilityRequest", "CoverageEligibilityResponse", "Claim", "ClaimResponse"],
  },
  {
    slug: "doctor-fee-accounting",
    name: "Doctor fee accounting",
    category: "billing",
    summary: "Calculate consultant fees and shares from billed services.",
    overview:
      "Fee rules are configured once per consultant and service. As bills are settled, the system works out what each doctor is owed and prepares the payout.",
    covers: [
      "Fee and revenue-share rules by doctor and service",
      "Payout statements for a chosen period",
      "Adjustments for refunds and cancelled services",
      "Reconciliation against settled invoices",
    ],
    resources: ["ChargeItem", "Invoice", "PaymentReconciliation", "Practitioner", "PractitionerRole"],
  },

  // ── Clinical & diagnostics ────────────────────────────────────────────────
  {
    slug: "laboratory",
    name: "Laboratory",
    category: "clinical",
    summary: "Order tests, track samples and release validated reports.",
    overview:
      "Test orders from the doctor's desk reach the lab with the patient context attached. Samples are tracked from collection to result, and validated reports flow back to the chart and the bill.",
    covers: [
      "Test catalogue, panels and reference ranges",
      "Sample collection, labelling and tracking",
      "Result entry, validation and amendments",
      "Report delivery to the chart and patient portal",
    ],
    resources: ["ServiceRequest", "Specimen", "Observation", "DiagnosticReport", "ActivityDefinition"],
  },
  {
    slug: "radiology",
    name: "Radiology",
    category: "clinical",
    summary: "Schedule imaging, record the study and share the report.",
    overview:
      "Imaging requests are scheduled against equipment and rooms. Radiologists report on the study, and the finished report is available to the requesting doctor straight away.",
    covers: [
      "Imaging requests and modality scheduling",
      "Study status from arrival to completion",
      "Structured reporting and addenda",
      "Report sharing with the requesting doctor",
    ],
    resources: ["ServiceRequest", "ImagingStudy", "DiagnosticReport", "Media", "Appointment"],
  },
  {
    slug: "cardiology",
    name: "Cardiology",
    category: "clinical",
    summary: "Keep cardiac tests, procedures and history in one place.",
    overview:
      "ECG, echo, stress tests and cardiac procedures are recorded against the patient and shown together, so a cardiologist sees the whole picture before the consultation starts.",
    covers: [
      "Cardiac test orders and results",
      "Procedure notes and device details",
      "Longitudinal view of cardiac measurements",
      "Reports for referring doctors",
    ],
    resources: ["Procedure", "Observation", "DiagnosticReport", "Condition"],
  },
  {
    slug: "emr-doctors-desk",
    name: "EMR doctor's desk",
    category: "clinical",
    summary: "One screen for history, orders, notes and prescriptions.",
    overview:
      "Doctors see the patient's history, results and allergies, then record the consultation, order investigations and prescribe. Prescriptions go to the pharmacy without paper.",
    covers: [
      "Problem list, allergies and past history",
      "Consultation notes and diagnosis coding",
      "Orders for labs, imaging and procedures",
      "Electronic prescriptions and care plans",
    ],
    resources: [
      "Encounter",
      "Condition",
      "Observation",
      "AllergyIntolerance",
      "MedicationRequest",
      "CarePlan",
      "Composition",
      "DocumentReference",
    ],
  },

  // ── Pharmacy & inpatient ──────────────────────────────────────────────────
  {
    slug: "pharmacy",
    name: "Pharmacy",
    category: "inpatient",
    summary: "Dispense against prescriptions and keep medicine stock accurate.",
    overview:
      "Prescriptions arrive from the doctor's desk and are dispensed against batch-level stock. Substitutions, returns and billing are recorded on the same transaction.",
    covers: [
      "Prescription queue for OP and IP",
      "Batch, expiry and stock tracking",
      "Substitution and return handling",
      "Dispense records that feed the bill",
    ],
    resources: ["Medication", "MedicationRequest", "MedicationDispense", "MedicationAdministration", "SupplyDelivery"],
  },
  {
    slug: "ward-bed-management",
    name: "Ward & bed management",
    category: "inpatient",
    summary: "Admit, transfer and discharge patients with a live bed board.",
    overview:
      "Admissions allocate a bed, transfers move the patient between wards, and discharge releases the bed. Nursing and billing both work from the same admission record.",
    covers: [
      "Admission and bed allocation",
      "Ward transfers with history",
      "Live bed occupancy by ward and class",
      "Discharge workflow and summary hand-off",
    ],
    resources: ["Encounter", "Location", "EpisodeOfCare", "Flag"],
  },
  {
    slug: "operation-theatre",
    name: "Operation theatre",
    category: "inpatient",
    summary: "Plan lists, assign teams and document each procedure.",
    overview:
      "Surgeries are booked against theatres and teams, with the patient's pre-operative information to hand. Notes, consumables and charges are recorded as the case proceeds.",
    covers: [
      "Theatre scheduling and list management",
      "Surgeon, anaesthetist and nursing assignment",
      "Operation notes and consumable usage",
      "Charges posted to the patient's account",
    ],
    resources: ["Procedure", "ServiceRequest", "Appointment", "Slot", "Practitioner", "Location", "Device"],
  },

  // ── Administration & operations ───────────────────────────────────────────
  {
    slug: "inventory",
    name: "Inventory",
    category: "operations",
    summary: "Track supplies from purchase request to department use.",
    overview:
      "Store teams raise requests, receive deliveries and issue items to departments. Stock levels and consumption are visible per location, so shortages show up before they reach the ward.",
    covers: [
      "Purchase requests and goods receipt",
      "Stock by store, department and batch",
      "Issue and return between locations",
      "Reorder levels and consumption reports",
    ],
    resources: ["SupplyRequest", "SupplyDelivery", "Device", "Location", "Organization"],
  },
  {
    slug: "medical-records",
    name: "Medical records (MRD)",
    category: "operations",
    summary: "Index, code and retrieve patient records and documents.",
    overview:
      "The records department indexes documents, assigns diagnosis codes and handles requests for copies. Retrieval is logged, so there is a trail of who opened what.",
    covers: [
      "Document indexing and retrieval",
      "Diagnosis and procedure coding",
      "Consent records and release of information",
      "Access trail for every record opened",
    ],
    resources: ["DocumentReference", "Composition", "Condition", "Consent", "Provenance"],
  },
  {
    slug: "asset-management",
    name: "Asset management",
    category: "operations",
    summary: "Know where equipment is and when it was last serviced.",
    overview:
      "Each piece of equipment has a record covering location, warranty and service history. Maintenance is scheduled in advance, and breakdowns are logged against the asset.",
    covers: [
      "Asset register with location and custodian",
      "Preventive maintenance schedules",
      "Breakdown and service history",
      "Warranty and contract expiry alerts",
    ],
    resources: ["Device", "DeviceMetric", "Location", "Organization"],
  },
  {
    slug: "hrms",
    name: "HR management",
    category: "operations",
    summary: "Staff records, attendance, leave and payroll for the hospital.",
    overview:
      "Employee records, rosters and leave sit alongside the clinical roster, so a doctor's availability in appointments matches their actual attendance.",
    covers: [
      "Employee records and credentials",
      "Rosters, attendance and leave",
      "Payroll preparation",
      "Training and compliance tracking",
    ],
    resources: ["Practitioner", "PractitionerRole", "Organization"],
    note: "FHIR has no payroll or leave resources. Those parts of this module use the hospital's own data model; only clinical staff identity and roles map to FHIR.",
  },

  // ── Specialized care ──────────────────────────────────────────────────────
  {
    slug: "cssd",
    name: "CSSD",
    category: "specialized",
    summary: "Follow instrument sets through every sterilisation cycle.",
    overview:
      "Instrument sets are tracked through washing, packing, sterilising and issue. If a cycle fails, you can see exactly which sets and which cases were affected.",
    covers: [
      "Instrument set definitions and counts",
      "Cycle records with load and result",
      "Issue to theatres and return",
      "Recall when a cycle is flagged",
    ],
    resources: ["Device", "Procedure", "Task", "Location"],
  },
  {
    slug: "dietary",
    name: "Dietary",
    category: "specialized",
    summary: "Turn diet orders into ward-wise meals.",
    overview:
      "Dietitians and doctors place diet orders, and kitchens see a ward-wise list of what to prepare and deliver. Changes to an order reach the kitchen the same day.",
    covers: [
      "Diet orders by patient and meal",
      "Ward-wise preparation lists",
      "Dietitian assessments and counselling notes",
      "Meal delivery and charge posting",
    ],
    resources: ["NutritionOrder", "Encounter", "Patient", "Location"],
  },
  {
    slug: "canteen",
    name: "Canteen",
    category: "specialized",
    summary: "Run the staff and visitor canteen alongside the hospital.",
    overview:
      "Menus, purchases, billing and staff meal accounts for the hospital cafeteria, kept in the same system as the rest of operations.",
    covers: [
      "Menus and item pricing",
      "Purchases and stock for the kitchen",
      "Counter billing and staff meal accounts",
      "Departmental food requests",
    ],
    resources: ["Location", "Organization", "ChargeItem"],
    note: "An operational module. It references locations and organisations but holds little clinical data.",
  },
  {
    slug: "physiotherapy",
    name: "Physiotherapy",
    category: "specialized",
    summary: "Plan sessions and record progress against treatment goals.",
    overview:
      "Therapists set treatment plans, book recurring sessions and record measurements as the patient recovers. Referring doctors can see progress without a phone call.",
    covers: [
      "Referrals and treatment plans",
      "Recurring session scheduling",
      "Progress measurements and goals",
      "Discharge summaries for the referrer",
    ],
    resources: ["ServiceRequest", "CarePlan", "Appointment", "Procedure", "Observation"],
  },
  {
    slug: "health-checkup",
    name: "Master health checkup",
    category: "specialized",
    summary: "Package preventive checkups from booking to final report.",
    overview:
      "Checkup packages bundle tests and consultations. A visitor is booked, moves through each station, and receives one consolidated report at the end.",
    covers: [
      "Package definitions and pricing",
      "Booking and station-by-station tracking",
      "Consolidated report with doctor's summary",
      "Corporate and individual billing",
    ],
    resources: ["PlanDefinition", "ServiceRequest", "DiagnosticReport", "Appointment", "Invoice"],
  },
  {
    slug: "dialysis",
    name: "Dialysis",
    category: "specialized",
    summary: "Schedule recurring sessions and chart each treatment.",
    overview:
      "Dialysis patients return on a fixed pattern. The module books chairs and machines, records each session's readings and keeps the long-term trend visible.",
    covers: [
      "Recurring session scheduling by chair and machine",
      "Per-session charting of vitals and parameters",
      "Machine and consumable usage",
      "Trend view across sessions",
    ],
    resources: ["Procedure", "Observation", "Device", "Appointment", "CarePlan"],
  },
  {
    slug: "blood-bank",
    name: "Blood bank",
    category: "specialized",
    summary: "Track blood from donor to transfusion.",
    overview:
      "Donations, components, compatibility testing and issue are recorded so that every unit can be traced to its donor and to the patient who received it.",
    covers: [
      "Donor registration and screening",
      "Component preparation and stock",
      "Cross-match and issue",
      "Transfusion records and reactions",
    ],
    resources: ["BiologicallyDerivedProduct", "Specimen", "Observation", "Procedure", "ServiceRequest", "Patient"],
  },
  {
    slug: "loyalty",
    name: "Loyalty programme",
    category: "specialized",
    summary: "Reward repeat patients with points and offers.",
    overview:
      "Configurable programmes award points or discounts for visits and services, with balances shown at billing.",
    covers: [
      "Programme and tier rules",
      "Points earned and redeemed at billing",
      "Offers and campaigns",
      "Member statements",
    ],
    resources: ["Patient", "Account", "Invoice", "Communication"],
    note: "Programme rules are hospital-specific. FHIR is used for patient, account and invoice references.",
  },

  // ── Insight & support ─────────────────────────────────────────────────────
  {
    slug: "mis-dashboard",
    name: "MIS dashboard",
    category: "insight",
    summary: "See operations, clinical and financial figures as they happen.",
    overview:
      "Leadership dashboards read from the same records the departments are working in, so the numbers match what staff see on the floor.",
    covers: [
      "Footfall, bed occupancy and turnaround times",
      "Revenue and collection by department",
      "Drill-down from a figure to its records",
      "Scheduled reports for management",
    ],
    resources: ["Measure", "MeasureReport", "Encounter", "Invoice"],
  },
  {
    slug: "issue-tracker",
    name: "Issue tracker",
    category: "insight",
    summary: "Log, assign and close operational and technical issues.",
    overview:
      "Staff raise an issue from wherever they are working. It is assigned, tracked against a due date and closed with a note, so nothing is lost in a message thread.",
    covers: [
      "Issue logging with category and priority",
      "Assignment and escalation",
      "Status history and comments",
      "Response-time reports",
    ],
    resources: ["Task", "Communication", "Practitioner"],
  },
];

// ── Helpers ─────────────────────────────────────────────────────────────────

export function getCategory(id: CategoryId): HmsCategory {
  return categories.find((c) => c.id === id)!;
}

export function getModule(slug: string): HmsModule | undefined {
  return modules.find((m) => m.slug === slug);
}

export function modulesByCategory(): { category: HmsCategory; items: HmsModule[] }[] {
  return categories.map((category) => ({
    category,
    items: modules.filter((m) => m.category === category.id),
  }));
}

/** Resource name → modules that use it. */
export function resourceIndex(): { resource: string; modules: HmsModule[] }[] {
  const map = new Map<string, HmsModule[]>();
  for (const m of modules) {
    for (const r of m.resources) {
      map.set(r, [...(map.get(r) ?? []), m]);
    }
  }
  return [...map.entries()]
    .map(([resource, mods]) => ({ resource, modules: mods }))
    .sort((a, b) => b.modules.length - a.modules.length || a.resource.localeCompare(b.resource));
}

/** Modules that share the most FHIR resources with `module`. */
export function relatedModules(module: HmsModule, limit = 4): HmsModule[] {
  return modules
    .filter((m) => m.slug !== module.slug)
    .map((m) => ({ m, shared: m.resources.filter((r) => module.resources.includes(r)).length }))
    .filter((x) => x.shared > 0)
    .sort((a, b) => b.shared - a.shared)
    .slice(0, limit)
    .map((x) => x.m);
}

export function fhirSpecUrl(resource: string): string {
  return `https://hl7.org/fhir/R4/${resource.toLowerCase()}.html`;
}
