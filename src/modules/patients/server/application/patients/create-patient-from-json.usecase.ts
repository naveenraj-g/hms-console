import type { Actor } from "@/modules/shared/entities/auth/actor";
import { parseFhirResourceJson } from "@/modules/shared/server/fhir/json-import";
import type { Patient } from "../../../entities/patient";
import type { PatientsService } from "../../domain/patients.service";

/**
 * Creates a Patient from a pasted FHIR R4 resource (see `parseFhirResourceJson` for what is checked and dropped
 * first). The FHIR server validates the rest.
 */
export const createPatientFromJsonUseCase =
  (service: PatientsService) =>
  (actor: Actor, json: string): Promise<Patient> =>
    service.createFromFhir(actor, parseFhirResourceJson(json, "Patient"));

export type CreatePatientFromJson = ReturnType<typeof createPatientFromJsonUseCase>;
