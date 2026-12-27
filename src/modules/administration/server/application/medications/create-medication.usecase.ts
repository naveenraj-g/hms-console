import type { Actor } from "@/modules/shared/entities/auth/actor";
import type { Medication } from "../../../entities/medication";
import type { MedicationCommand, MedicationsService } from "../../domain/medications.service";
import { normaliseMedication } from "./normalise-medication";

/** Creates a medication from the form command. */
export const createMedicationUseCase =
  (service: MedicationsService) =>
  (actor: Actor, command: MedicationCommand): Promise<Medication> =>
    service.create(actor, normaliseMedication(command));

export type CreateMedication = ReturnType<typeof createMedicationUseCase>;
