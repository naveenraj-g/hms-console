import type { Admission, AdmissionInput } from "@/modules/shared/entities/admission";
import type { Actor } from "@/modules/shared/entities/auth/actor";

/** The inpatient stays (Encounters of class IMP) and what the coordinator does with them (the "port"). */
export interface InpatientAdmissionsService {
  /** One patient's stays, newest first. */
  listForPatient(actor: Actor, patientId: string): Promise<Admission[]>;
  /** Every planned stay of the clinic: the doctors' requests and the coordinator's own plans, newest first. */
  listPlanned(actor: Actor): Promise<Admission[]>;
  /** Every patient who is in the hospital now (stays in progress), newest first. */
  listInHospital(actor: Actor): Promise<Admission[]>;
  /** A new stay for a patient: planned for later, or in progress now. Returns the Encounter's id. */
  create(actor: Actor, input: AdmissionInput): Promise<string>;
  /** The patient has come: planned becomes in progress, in `placeId` (empty keeps the planned place). */
  start(actor: Actor, id: string, placeId: string): Promise<void>;
  /** One stay for the quick view (the stay and its FHIR resources), or null when there is none with this id. */
  view(actor: Actor, id: string): Promise<{ entity: Admission; fhir: Record<string, unknown>; related: { title: string; fhir: Record<string, unknown> }[] } | null>;
  /** The patient who is in the hospital moves to another place: the new one is taken, the old one freed. */
  transfer(actor: Actor, id: string, placeId: string): Promise<void>;
  cancel(actor: Actor, id: string): Promise<void>;
  discharge(actor: Actor, id: string): Promise<void>;
}
