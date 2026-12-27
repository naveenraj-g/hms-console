import type { Actor } from "@/modules/shared/entities/auth/actor";
import type { Medication } from "../../../entities/medication";
import type { ListMedicationsQuery, MedicationsService } from "../../domain/medications.service";
import type { Page } from "../../domain/organizations.service";

/** Lists medications (one page, matching the query). */
export const listMedicationsUseCase =
  (service: MedicationsService) =>
  (actor: Actor, query: ListMedicationsQuery): Promise<Page<Medication>> =>
    service.list(actor, query);

export type ListMedications = ReturnType<typeof listMedicationsUseCase>;
