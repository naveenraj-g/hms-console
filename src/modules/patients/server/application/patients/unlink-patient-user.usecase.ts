import type { Actor } from "@/modules/shared/entities/auth/actor";
import type { PatientsService } from "../../domain/patients.service";

/** Clears the user link of a patient. Safe to repeat; the patient record itself is untouched. */
export const unlinkPatientUserUseCase =
  (service: PatientsService) =>
  (actor: Actor, id: string): Promise<void> =>
    service.unlinkUser(actor, id);

export type UnlinkPatientUser = ReturnType<typeof unlinkPatientUserUseCase>;
