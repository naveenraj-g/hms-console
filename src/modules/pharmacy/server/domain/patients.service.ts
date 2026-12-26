import type { Actor } from "@/modules/shared/entities/auth/actor";
import type { ListQuery, Page } from "@/modules/shared/server/fhir/resource-service";
import type { PharmacyPatient, PharmacyPatientSort } from "../../entities/pharmacy-patient";

/** The clinic's patients, as the pharmacy desk finds them (the "port"). */
export interface PharmacyPatientsService {
  list(actor: Actor, query: ListQuery<PharmacyPatientSort>): Promise<Page<PharmacyPatient>>;
  get(actor: Actor, id: string): Promise<PharmacyPatient | null>;
  /** The Practitioner record the signed-in user is linked to, or null. */
  me(actor: Actor): Promise<{ id: string } | null>;
}
