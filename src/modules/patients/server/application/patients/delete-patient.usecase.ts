import type { Actor } from "@/modules/shared/entities/auth/actor";
import type { PatientsService } from "../../domain/patients.service";

/** Deletes a patient. The FHIR server decides whether it may go (for example it refuses while others point at it). */
export const deletePatientUseCase =
  (service: PatientsService) =>
  (actor: Actor, id: string): Promise<void> =>
    service.delete(actor, id);

export type DeletePatient = ReturnType<typeof deletePatientUseCase>;
