import type { Actor } from "@/modules/shared/entities/auth/actor";
import type { Medication } from "../../../entities/medication";
import type { MedicationsService } from "../../domain/medications.service";

/** Loads one medication by id for editing. */
export const getMedicationUseCase =
  (service: MedicationsService) =>
  (actor: Actor, id: string): Promise<Medication> =>
    service.get(actor, id);

export type GetMedication = ReturnType<typeof getMedicationUseCase>;
