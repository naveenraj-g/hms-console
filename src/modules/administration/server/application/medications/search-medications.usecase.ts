import type { Actor } from "@/modules/shared/entities/auth/actor";
import { clampLimit } from "@/modules/shared/server/fhir/resource-service";
import type { MedicationsService } from "../../domain/medications.service";
import { toMedicationOption, type MedicationOption } from "../../interface-adapters/medications/medication.option";

/** The first medications matching the typed text, as links for a "pick one" field. */
export const searchMedicationOptionsUseCase =
  (service: MedicationsService) =>
  async (actor: Actor, text: string, limit = 20): Promise<MedicationOption[]> => {
    const page = await service.list(actor, {
      search: text.trim().slice(0, 80),
      statuses: [],
      page: 1,
      pageSize: clampLimit(limit),
    });
    return page.items.map(toMedicationOption);
  };

export type SearchMedicationOptions = ReturnType<typeof searchMedicationOptionsUseCase>;
