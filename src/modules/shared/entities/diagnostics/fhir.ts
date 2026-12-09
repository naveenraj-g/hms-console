/**
 * The parts of FHIR R4 that pass between the doctor who orders a test and the laboratory that performs it, in the FHIR
 * server's own shape.
 */
export interface Concept {
  coding?: { system?: string; code?: string; display?: string }[];
  text?: string;
}
export interface Ref {
  reference: string;
  display?: string;
}

export interface ServiceRequest {
  resourceType: "ServiceRequest";
  id: string;
  status: "active" | "revoked" | "completed";
  intent: "order";
  priority: "routine" | "urgent" | "stat";
  category: Concept[];
  code: Concept;
  subject: Ref;
  encounter: Ref;
  authoredOn: string;
  requester: Ref;
  note?: { text: string }[];
}

/** The laboratory's work on one order: accepted, in progress, then completed; or declined with a reason. */
export interface LabTask {
  resourceType: "Task";
  id: string;
  status: "accepted" | "in-progress" | "rejected" | "completed";
  intent: "order";
  focus: Ref;
  for: Ref;
  owner: { display: string };
  authoredOn: string;
  lastModified: string;
  statusReason?: { text: string };
}

export interface Specimen {
  resourceType: "Specimen";
  id: string;
  /** `unsatisfactory`: rejected by the laboratory; a new sample is needed. */
  status: "available" | "unsatisfactory";
  accessionIdentifier: { value: string };
  type: Concept;
  subject: Ref;
  request: Ref[];
  /** The tube or pot the sample is in. */
  container?: { type: Concept; capacityText?: string }[];
  collection: {
    collectedDateTime: string;
    collector?: { display: string };
    quantity?: { value: number; unit: "mL" };
  };
  /** Why the laboratory could not use it (haemolysed, clotted, ...), when `status` is `unsatisfactory`. */
  condition?: Concept[];
  note?: { text: string }[];
}

export interface ImagingStudy {
  resourceType: "ImagingStudy";
  id: string;
  status: "available";
  identifier: { value: string }[];
  modality: {
    system: "http://dicom.nema.org/resources/ontology/DCM";
    code: string;
  }[];
  subject: Ref;
  basedOn: Ref[];
  started: string;
  /** Free description of what was scanned, for example "CT abdomen with contrast". */
  description?: string;
  numberOfSeries?: number;
  numberOfInstances?: number;
  series?: {
    uid: string;
    number: number;
    modality: {
      system: "http://dicom.nema.org/resources/ontology/DCM";
      code: string;
    };
    bodySite?: { display: string };
    performer?: { actor: { display: string } }[];
  }[];
  note?: { text: string }[];
}

/** One measured value, or the findings of a scan. */
export interface ResultObservation {
  resourceType: "Observation";
  id: string;
  status: "final";
  category: Concept[];
  code: Concept;
  subject: Ref;
  basedOn: Ref[];
  specimen?: Ref;
  effectiveDateTime: string;
  valueQuantity?: { value: number; unit: string };
  valueString?: string;
  referenceRange?: { low?: { value: number }; high?: { value: number } }[];
  /** H, L or A (abnormal) from the v3 ObservationInterpretation codes; left out when normal. */
  interpretation?: Concept[];
  /** The analyser the value came from. */
  device?: { display: string };
  /** The technician's remark on the test. */
  note?: { text: string }[];
}

export interface DiagnosticReport {
  resourceType: "DiagnosticReport";
  id: string;
  /** `preliminary`: released early, to be finalised later. `amended`: replaces an earlier released version, which stays on record. */
  status: "preliminary" | "final" | "amended";
  category: Concept[];
  code: Concept;
  subject: Ref;
  basedOn: Ref[];
  /** Who reported it. */
  performer?: { display: string }[];
  relatesTo?: { code: "replaces"; target: Ref }[];
  extension?: { url: string; valueString: string }[];
  specimen?: Ref[];
  imagingStudy?: Ref[];
  result: Ref[];
  effectiveDateTime: string;
  issued: string;
  conclusion: string;
  /** `fileId` is the file in FileNest; the sample reports have none. */
  presentedForm?: {
    title: string;
    contentType: string;
    size: number;
    fileId?: string;
  }[];
}
