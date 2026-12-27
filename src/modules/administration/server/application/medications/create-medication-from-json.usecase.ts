import type { Actor } from "@/modules/shared/entities/auth/actor";
import type { Medication } from "../../../entities/medication";
import type { MedicationsService } from "../../domain/medications.service";

/** Creates a medication from a raw FHIR JSON document. */
export const createMedicationFromJsonUseCase =
  (service: MedicationsService) =>
  (actor: Actor, fhir: Record<string, unknown>): Promise<Medication> =>
    service.createFromJson(actor, fhir);

export type CreateMedicationFromJson = ReturnType<typeof createMedicationFromJsonUseCase>;
