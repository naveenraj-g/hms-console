import type { Admission, AdmissionInput } from "@/modules/shared/entities/admission";
import type { Actor } from "@/modules/shared/entities/auth/actor";
import { FHIR_ID } from "@/modules/shared/entities/fhir/fhir-id";
import { NotFoundError } from "@/modules/shared/server/errors";
import type { InpatientAdmissionsService } from "../../domain/admissions.service";

/** One patient's stays (an id that is not a plain id is never put into a search). */
export const listPatientAdmissionsUseCase =
  (service: InpatientAdmissionsService) =>
  (actor: Actor, patientId: string): Promise<Admission[]> => {
    if (!FHIR_ID.test(patientId)) throw new NotFoundError("This patient was not found");
    return service.listForPatient(actor, patientId);
  };

/** Every planned stay of the clinic, for the coordinator's waiting list. */
export const listPlannedAdmissionsUseCase =
  (service: InpatientAdmissionsService) =>
  (actor: Actor): Promise<Admission[]> =>
    service.listPlanned(actor);

/** Every stay in progress: who is in the hospital now. */
export const listInHospitalUseCase =
  (service: InpatientAdmissionsService) =>
  (actor: Actor): Promise<Admission[]> =>
    service.listInHospital(actor);

/** The coordinator admits a patient directly: planned for later, or in the bed now. */
export const createAdmissionUseCase =
  (service: InpatientAdmissionsService) =>
  async (actor: Actor, input: AdmissionInput): Promise<{ id: string }> => ({ id: await service.create(actor, { ...input, appointmentId: "" }) });

/** One stay for the quick view; an id that is not a plain id is never put into a search. */
export const viewAdmissionUseCase =
  (service: InpatientAdmissionsService) =>
  async (actor: Actor, id: string) => {
    if (!FHIR_ID.test(id)) throw new NotFoundError("This admission was not found");
    const found = await service.view(actor, id);
    if (!found) throw new NotFoundError("This admission was not found");
    return found;
  };

export const startAdmissionUseCase =
  (service: InpatientAdmissionsService) =>
  (actor: Actor, input: { encounterId: string; placeId: string }): Promise<void> =>
    service.start(actor, input.encounterId, input.placeId);

export const transferAdmissionUseCase =
  (service: InpatientAdmissionsService) =>
  (actor: Actor, input: { encounterId: string; placeId: string }): Promise<void> =>
    service.transfer(actor, input.encounterId, input.placeId);

export const cancelAdmissionUseCase =
  (service: InpatientAdmissionsService) =>
  (actor: Actor, encounterId: string): Promise<void> =>
    service.cancel(actor, encounterId);

export const dischargeAdmissionUseCase =
  (service: InpatientAdmissionsService) =>
  (actor: Actor, encounterId: string): Promise<void> =>
    service.discharge(actor, encounterId);

export type TransferAdmission = ReturnType<typeof transferAdmissionUseCase>;
export type ViewAdmission = ReturnType<typeof viewAdmissionUseCase>;
export type ListPatientAdmissions = ReturnType<typeof listPatientAdmissionsUseCase>;
export type ListPlannedAdmissions = ReturnType<typeof listPlannedAdmissionsUseCase>;
export type ListInHospital = ReturnType<typeof listInHospitalUseCase>;
export type CreateAdmission = ReturnType<typeof createAdmissionUseCase>;
export type StartAdmission = ReturnType<typeof startAdmissionUseCase>;
export type CancelAdmission = ReturnType<typeof cancelAdmissionUseCase>;
export type DischargeAdmission = ReturnType<typeof dischargeAdmissionUseCase>;
