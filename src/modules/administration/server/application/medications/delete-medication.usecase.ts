import type { Actor } from "@/modules/shared/entities/auth/actor";
import type { MedicationsService } from "../../domain/medications.service";

/** Deletes a medication by id. */
export const deleteMedicationUseCase =
  (service: MedicationsService) =>
  (actor: Actor, id: string): Promise<void> =>
    service.delete(actor, id);

export type DeleteMedication = ReturnType<typeof deleteMedicationUseCase>;
