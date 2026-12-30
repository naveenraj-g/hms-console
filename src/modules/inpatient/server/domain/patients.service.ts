import type { Actor } from "@/modules/shared/entities/auth/actor";
import type { ListQuery, Page } from "@/modules/shared/server/fhir/resource-service";
import type { InpatientPatient, InpatientPatientSort } from "../../entities/inpatient-patient";

/** The clinic's patients, as the inpatient coordinator finds them (the "port"). */
export interface InpatientPatientsService {
  list(actor: Actor, query: ListQuery<InpatientPatientSort>): Promise<Page<InpatientPatient>>;
  get(actor: Actor, id: string): Promise<InpatientPatient | null>;
  /** The Practitioner record the signed-in user is linked to, or null. */
  me(actor: Actor): Promise<{ id: string } | null>;
}
