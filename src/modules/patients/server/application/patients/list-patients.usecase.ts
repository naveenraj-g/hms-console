import type { Actor } from "@/modules/shared/entities/auth/actor";
import { boundedQuery, type ListQuery, type Page } from "@/modules/shared/server/fhir/resource-service";
import type { Patient } from "../../../entities/patient";
import type { PatientsService, PatientSortField } from "../../domain/patients.service";

/** Lists patients; the search text is trimmed and the page and page size are kept within bounds. */
export const listPatientsUseCase =
  (service: PatientsService) =>
  (actor: Actor, query: ListQuery<PatientSortField>): Promise<Page<Patient>> =>
    service.list(actor, boundedQuery(query));

export type ListPatients = ReturnType<typeof listPatientsUseCase>;
