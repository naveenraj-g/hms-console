import type { Actor } from "@/modules/shared/entities/auth/actor";
import type { Patient } from "../../../entities/patient";
import type { PatientsService } from "../../domain/patients.service";

/** One patient by id (NOT_FOUND when it does not exist). */
export const getPatientUseCase =
  (service: PatientsService) =>
  (actor: Actor, id: string): Promise<Patient> =>
    service.get(actor, id);

export type GetPatient = ReturnType<typeof getPatientUseCase>;
