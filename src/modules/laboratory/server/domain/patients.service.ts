import type { Actor } from "@/modules/shared/entities/auth/actor";
import type { ListQuery, Page } from "@/modules/shared/server/fhir/resource-service";
import type { LabPatient, LabPatientSort } from "../../entities/lab-patient";

/** The clinic's patients, as the laboratory finds them (the "port"). */
export interface LabPatientsService {
  list(actor: Actor, query: ListQuery<LabPatientSort>): Promise<Page<LabPatient>>;
  get(actor: Actor, id: string): Promise<LabPatient | null>;
}
