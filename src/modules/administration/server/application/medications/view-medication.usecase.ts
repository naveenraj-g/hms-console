import type { Actor } from "@/modules/shared/entities/auth/actor";
import type { ResourceView } from "@/modules/shared/server/fhir/resource-service";
import type { Medication } from "../../../entities/medication";
import type { MedicationsService } from "../../domain/medications.service";

/** Fetches one medication and its raw FHIR JSON for quick view. */
export const viewMedicationUseCase =
  (service: MedicationsService) =>
  (actor: Actor, id: string): Promise<ResourceView<Medication>> =>
    service.view(actor, id);

export type ViewMedication = ReturnType<typeof viewMedicationUseCase>;
