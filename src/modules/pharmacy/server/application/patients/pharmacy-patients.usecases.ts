import type { Actor } from "@/modules/shared/entities/auth/actor";
import { NotFoundError } from "@/modules/shared/server/errors";
import { boundedQuery, type ListQuery, type Page } from "@/modules/shared/server/fhir/resource-service";
import { isFhirId, type PharmacyPatient, type PharmacyPatientSort } from "../../../entities/pharmacy-patient";
import type { PharmacyPatientsService } from "../../domain/patients.service";

/** One page of the clinic's patients; the search is trimmed and the page size kept within bounds. */
export const listPharmacyPatientsUseCase =
  (service: PharmacyPatientsService) =>
  (actor: Actor, query: ListQuery<PharmacyPatientSort>): Promise<Page<PharmacyPatient>> =>
    service.list(actor, boundedQuery(query));

/** One patient, or "not found" (also for an id that is not a plain id: it is never put into a search). */
export const getPharmacyPatientUseCase =
  (service: PharmacyPatientsService) =>
  async (actor: Actor, id: string): Promise<PharmacyPatient> => {
    const patient = isFhirId(id) ? await service.get(actor, id) : null;
    if (!patient) throw new NotFoundError("This patient was not found");
    return patient;
  };

export type ListPharmacyPatients = ReturnType<typeof listPharmacyPatientsUseCase>;
export type GetPharmacyPatient = ReturnType<typeof getPharmacyPatientUseCase>;

/** The biller's own Practitioner record; null when the account is not linked (the pages then show a notice and nothing is saved). */
export const getMeUseCase =
  (service: PharmacyPatientsService) =>
  (actor: Actor): Promise<{ id: string } | null> =>
    service.me(actor);

export type GetMe = ReturnType<typeof getMeUseCase>;
