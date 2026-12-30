import type { Actor } from "@/modules/shared/entities/auth/actor";
import { NotFoundError } from "@/modules/shared/server/errors";
import { FHIR_ID } from "@/modules/shared/entities/fhir/fhir-id";
import { boundedQuery, type ListQuery, type Page } from "@/modules/shared/server/fhir/resource-service";
import type { InpatientPatient, InpatientPatientSort } from "../../../entities/inpatient-patient";
import type { InpatientPatientsService } from "../../domain/patients.service";

/** One page of the clinic's patients; the search is trimmed and the page size kept within bounds. */
export const listInpatientPatientsUseCase =
  (service: InpatientPatientsService) =>
  (actor: Actor, query: ListQuery<InpatientPatientSort>): Promise<Page<InpatientPatient>> =>
    service.list(actor, boundedQuery(query));

/** One patient, or "not found" (also for an id that is not a plain id: it is never put into a search). */
export const getInpatientPatientUseCase =
  (service: InpatientPatientsService) =>
  async (actor: Actor, id: string): Promise<InpatientPatient> => {
    const patient = FHIR_ID.test(id) ? await service.get(actor, id) : null;
    if (!patient) throw new NotFoundError("This patient was not found");
    return patient;
  };

/** The coordinator's own Practitioner record; null when the account is not linked (the pages then show a notice). */
export const getMeUseCase =
  (service: InpatientPatientsService) =>
  (actor: Actor): Promise<{ id: string } | null> =>
    service.me(actor);

export type ListInpatientPatients = ReturnType<typeof listInpatientPatientsUseCase>;
export type GetInpatientPatient = ReturnType<typeof getInpatientPatientUseCase>;
export type GetMe = ReturnType<typeof getMeUseCase>;
