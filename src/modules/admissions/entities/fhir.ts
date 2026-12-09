/**
 * The parts of FHIR R4 the admission screens use, in the FHIR server's own shape, so the sample data can be replaced
 * by gateway reads without changing what the screens understand.
 */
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

/** A ward, a room or a bed; `partOf` makes the tree and a bed's `operationalStatus` says whether it can be used. */
export interface Location {
  resourceType: "Location";
  id: string;
  status: "active";
  name: string;
  description?: string;
  physicalType: CodeableConcept;
  type?: CodeableConcept[];
  partOf?: Reference;
  /** HL7 v2 table 0116: U unoccupied, O occupied, H housekeeping, C closed. */
  operationalStatus?: Coding;
}

export interface Encounter {
  resourceType: "Encounter";
  id: string;
  status: "in-progress";
  class: Coding;
  priority?: CodeableConcept;
  subject: Reference;
  participant: { type: CodeableConcept[]; individual: Reference }[];
  period: { start: string };
  reasonCode?: CodeableConcept[];
  hospitalization?: { admitSource?: CodeableConcept; dietPreference?: CodeableConcept[] };
  location: { location: Reference; status: "active"; period: { start: string } }[];
}
