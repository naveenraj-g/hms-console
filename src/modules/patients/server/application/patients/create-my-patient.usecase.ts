import type { Actor } from "@/modules/shared/entities/auth/actor";
import type { Patient, TPatientForm } from "../../../entities/patient";
import type { PatientsService } from "../../domain/patients.service";
import { normalisePatient } from "./normalise-patient";

/**
 * Self-registration: creates the patient and links it to the calling user in one step. The same rules as
 * `createPatientUseCase` apply first; the gateway refuses it when that user is already linked to a patient.
 */
export const createMyPatientUseCase =
  (service: PatientsService) =>
  (actor: Actor, command: TPatientForm): Promise<Patient> =>
    service.createMine(actor, normalisePatient(command));

export type CreateMyPatient = ReturnType<typeof createMyPatientUseCase>;
