/**
 * Structural data for the DrGodly HMS module catalog: which module exists, which
 * department it belongs to and which FHIR R4 resources it uses.
 * All display text (names, summaries, descriptions) lives in messages/<locale>/.
 * Plain data + helpers, no framework imports (safe to use from server or client).
 */

import type messages from "../../../../messages/en";

/** Module slugs and category ids come from the English message files. */
export type ModuleSlug = keyof (typeof messages)["modules"];
export type CategoryId = keyof (typeof messages)["categories"];

export interface HmsCategory {
  id: CategoryId;
  /** Marker colour, borrowed from blood-collection tube caps. */
  cap: string;
}

export interface HmsModule {
  slug: ModuleSlug;
  category: CategoryId;
  /** FHIR R4 resource names. Pages link each one to the HL7 R4 spec. */
  resources: string[];
}

export const categories: HmsCategory[] = [
  { id: "front-office", cap: "#8E7CC3" },
  { id: "billing", cap: "#D4A017" },
  { id: "clinical", cap: "#C4443B" },
  { id: "inpatient", cap: "#3F9A5E" },
  { id: "operations", cap: "#4A9AD0" },
  { id: "specialized", cap: "#E08A3C" },
  { id: "insight", cap: "#7C8A94" },
];

export const modules: HmsModule[] = [
  // ── front-office ────────────────────────────────────────────────
  { slug: "front-office", category: "front-office", resources: ["Patient", "RelatedPerson", "Coverage", "Encounter", "Appointment"] },
  { slug: "online-appointments", category: "front-office", resources: ["Schedule", "Slot", "Appointment", "Practitioner", "PractitionerRole", "Location"] },
  { slug: "patient-feedback", category: "front-office", resources: ["Questionnaire", "QuestionnaireResponse", "Communication"] },
  // ── billing ─────────────────────────────────────────────────────
  { slug: "op-ip-billing", category: "billing", resources: ["Account", "ChargeItem", "ChargeItemDefinition", "Invoice", "PaymentNotice", "PaymentReconciliation"] },
  { slug: "insurance", category: "billing", resources: ["Coverage", "CoverageEligibilityRequest", "CoverageEligibilityResponse", "Claim", "ClaimResponse"] },
  { slug: "doctor-fee-accounting", category: "billing", resources: ["ChargeItem", "Invoice", "PaymentReconciliation", "Practitioner", "PractitionerRole"] },
  // ── clinical ────────────────────────────────────────────────────
  { slug: "laboratory", category: "clinical", resources: ["ServiceRequest", "Specimen", "Observation", "DiagnosticReport", "ActivityDefinition"] },
  { slug: "radiology", category: "clinical", resources: ["ServiceRequest", "ImagingStudy", "DiagnosticReport", "Media", "Appointment"] },
  { slug: "cardiology", category: "clinical", resources: ["Procedure", "Observation", "DiagnosticReport", "Condition"] },
  { slug: "emr-doctors-desk", category: "clinical", resources: ["Encounter", "Condition", "Observation", "AllergyIntolerance", "MedicationRequest", "CarePlan", "Composition", "DocumentReference"] },
  // ── inpatient ───────────────────────────────────────────────────
  { slug: "pharmacy", category: "inpatient", resources: ["Medication", "MedicationRequest", "MedicationDispense", "MedicationAdministration", "SupplyDelivery"] },
  { slug: "ward-bed-management", category: "inpatient", resources: ["Encounter", "Location", "EpisodeOfCare", "Flag"] },
  { slug: "operation-theatre", category: "inpatient", resources: ["Procedure", "ServiceRequest", "Appointment", "Slot", "Practitioner", "Location", "Device"] },
  // ── operations ──────────────────────────────────────────────────
  { slug: "inventory", category: "operations", resources: ["SupplyRequest", "SupplyDelivery", "Device", "Location", "Organization"] },
  { slug: "medical-records", category: "operations", resources: ["DocumentReference", "Composition", "Condition", "Consent", "Provenance"] },
  { slug: "asset-management", category: "operations", resources: ["Device", "DeviceMetric", "Location", "Organization"] },
  { slug: "hrms", category: "operations", resources: ["Practitioner", "PractitionerRole", "Organization"] },
  // ── specialized ─────────────────────────────────────────────────
  { slug: "cssd", category: "specialized", resources: ["Device", "Procedure", "Task", "Location"] },
  { slug: "dietary", category: "specialized", resources: ["NutritionOrder", "Encounter", "Patient", "Location"] },
  { slug: "canteen", category: "specialized", resources: ["Location", "Organization", "ChargeItem"] },
  { slug: "physiotherapy", category: "specialized", resources: ["ServiceRequest", "CarePlan", "Appointment", "Procedure", "Observation"] },
  { slug: "health-checkup", category: "specialized", resources: ["PlanDefinition", "ServiceRequest", "DiagnosticReport", "Appointment", "Invoice"] },
  { slug: "dialysis", category: "specialized", resources: ["Procedure", "Observation", "Device", "Appointment", "CarePlan"] },
  { slug: "blood-bank", category: "specialized", resources: ["BiologicallyDerivedProduct", "Specimen", "Observation", "Procedure", "ServiceRequest", "Patient"] },
  { slug: "loyalty", category: "specialized", resources: ["Patient", "Account", "Invoice", "Communication"] },
  // ── insight ─────────────────────────────────────────────────────
  { slug: "mis-dashboard", category: "insight", resources: ["Measure", "MeasureReport", "Encounter", "Invoice"] },
  { slug: "issue-tracker", category: "insight", resources: ["Task", "Communication", "Practitioner"] },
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
