import type { Actor } from "@/modules/shared/entities/auth/actor";
import type { Patient, TPatientForm } from "../../../entities/patient";
import type { PatientsService } from "../../domain/patients.service";
import { normalisePatient } from "./normalise-patient";

/** Creates a patient (see `normalisePatient` for the rules applied first). */
export const createPatientUseCase =
  (service: PatientsService) =>
  (actor: Actor, command: TPatientForm): Promise<Patient> =>
    service.create(actor, normalisePatient(command));

export type CreatePatient = ReturnType<typeof createPatientUseCase>;
