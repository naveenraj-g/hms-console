import type { Actor } from "@/modules/shared/entities/auth/actor";
import { parseFhirResourceJson } from "@/modules/shared/server/fhir/json-import";
import type { Medication } from "../../../entities/medication";
import type { MedicationsService } from "../../domain/medications.service";

/** Parses pasted FHIR JSON as a Medication and creates it on the server. */
export const createMedicationFromJsonUseCase =
  (service: MedicationsService) =>
  (actor: Actor, json: string): Promise<Medication> =>
    service.createFromFhir(actor, parseFhirResourceJson(json, "Medication"));

export type CreateMedicationFromJson = ReturnType<typeof createMedicationFromJsonUseCase>;
