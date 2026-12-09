import type { ServiceRequest } from "@/modules/shared/entities/diagnostics/fhir";

export type { ServiceRequest };

/** The parts of FHIR R4 a doctor records here, in the FHIR server's own shape. */
export interface Coding {
  system?: string;
  code?: string;
  display?: string;
}
export interface CodeableConcept {
  coding?: Coding[];
  text?: string;
}
export interface Reference {
  reference: string;
  display?: string;
}
export interface Quantity {
  value: number;
  unit: string;
  system: "http://unitsofmeasure.org";
  code: string;
}

interface InEncounter {
  id: string;
  subject: Reference;
  encounter: Reference;
}

/** The SOAP note: FHIR R4 has no note resource of its own, so each part is one answered item. */
export interface QuestionnaireResponse extends InEncounter {
  resourceType: "QuestionnaireResponse";
  status: "in-progress" | "completed";
  authored: string;
  author: Reference;
  item: { linkId: "subjective" | "objective" | "assessment" | "plan"; answer: { valueString: string }[] }[];
}

export interface Observation extends InEncounter {
  resourceType: "Observation";
  status: "final" | "entered-in-error";
  category: CodeableConcept[];
  code: CodeableConcept;
  effectiveDateTime: string;
  valueQuantity?: Quantity;
  component?: { code: CodeableConcept; valueQuantity: Quantity }[];
  /** Present or absent for an examination finding, the habit's answer for social history. */
  valueCodeableConcept?: CodeableConcept;
  note?: { text: string }[];
}

export interface Condition extends InEncounter {
  resourceType: "Condition";
  clinicalStatus?: CodeableConcept;
  verificationStatus: CodeableConcept;
  code: CodeableConcept;
  recordedDate: string;
}

export interface MedicationRequest extends InEncounter {
  resourceType: "MedicationRequest";
  status: "active" | "stopped";
  intent: "order";
  category: CodeableConcept[];
  medicationCodeableConcept: CodeableConcept;
  authoredOn: string;
  requester: Reference;
  dosageInstruction: {
    text: string;
    route?: CodeableConcept;
    additionalInstruction?: CodeableConcept[];
    timing?: { code: CodeableConcept };
  }[];
  dispenseRequest?: { expectedSupplyDuration: Quantity };
}
