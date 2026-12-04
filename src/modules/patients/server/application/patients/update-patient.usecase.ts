import type { Actor } from "@/modules/shared/entities/auth/actor";
import type { Patient, TPatientForm } from "../../../entities/patient";
import type { PatientsService } from "../../domain/patients.service";
import { normalisePatient } from "./normalise-patient";

/** Updates a patient with everything the form holds; elements left empty are removed from the record. */
export const updatePatientUseCase =
  (service: PatientsService) =>
  (actor: Actor, id: string, command: TPatientForm): Promise<Patient> =>
    service.update(actor, id, normalisePatient(command));

export type UpdatePatient = ReturnType<typeof updatePatientUseCase>;
