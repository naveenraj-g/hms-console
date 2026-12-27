import type { Actor } from "@/modules/shared/entities/auth/actor";
import type { Medication } from "../../../entities/medication";
import type { MedicationCommand, MedicationsService } from "../../domain/medications.service";
import { normaliseMedication } from "./normalise-medication";

/** Updates an existing medication by id. */
export const updateMedicationUseCase =
  (service: MedicationsService) =>
  (actor: Actor, id: string, command: MedicationCommand): Promise<Medication> =>
    service.update(actor, id, normaliseMedication(command));

export type UpdateMedication = ReturnType<typeof updateMedicationUseCase>;
