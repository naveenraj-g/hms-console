import type { Actor } from "@/modules/shared/entities/auth/actor";
import { NotFoundError } from "@/modules/shared/server/errors";
import { boundedQuery, type ListQuery, type Page } from "@/modules/shared/server/fhir/resource-service";
import { isPatientId, type LabPatient, type LabPatientSort } from "../../../entities/lab-patient";
import type { LabPatientsService } from "../../domain/patients.service";

/** One page of the clinic's patients; the search is trimmed and the page size kept within bounds. */
export const listLabPatientsUseCase =
  (service: LabPatientsService) =>
  (actor: Actor, query: ListQuery<LabPatientSort>): Promise<Page<LabPatient>> =>
    service.list(actor, boundedQuery(query));

/** One patient, or "not found" (also for an id that is not a plain id: it is never put into a search). */
export const getLabPatientUseCase =
  (service: LabPatientsService) =>
  async (actor: Actor, id: string): Promise<LabPatient> => {
    const patient = isPatientId(id) ? await service.get(actor, id) : null;
    if (!patient) throw new NotFoundError("This patient was not found");
    return patient;
  };

export type ListLabPatients = ReturnType<typeof listLabPatientsUseCase>;
export type GetLabPatient = ReturnType<typeof getLabPatientUseCase>;
