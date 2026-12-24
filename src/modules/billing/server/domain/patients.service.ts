import type { Actor } from "@/modules/shared/entities/auth/actor";
import type { ListQuery, Page } from "@/modules/shared/server/fhir/resource-service";
import type { BillingPatient, BillingPatientSort } from "../../entities/billing-patient";

/** The clinic's patients, as the billing desk finds them (the "port"). */
export interface BillingPatientsService {
  list(actor: Actor, query: ListQuery<BillingPatientSort>): Promise<Page<BillingPatient>>;
  get(actor: Actor, id: string): Promise<BillingPatient | null>;
  /** The Practitioner record the signed-in user is linked to, or null. */
  me(actor: Actor): Promise<{ id: string } | null>;
}
