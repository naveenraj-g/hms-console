import type { Actor } from "@/modules/shared/entities/auth/actor";
import { clampLimit } from "@/modules/shared/server/fhir/resource-service";
import type { HealthcareServicesService } from "../../domain/healthcare-services.service";
import { toHealthcareServiceOption, type HealthcareServiceOption } from "../../interface-adapters/healthcare-services/healthcare-service.option";

/** The first healthcare services matching the typed text, as links for a "pick one" field. */
export const searchHealthcareServiceOptionsUseCase =
  (service: HealthcareServicesService) =>
  async (actor: Actor, text: string, limit = 20): Promise<HealthcareServiceOption[]> => {
    const page = await service.list(actor, {
      search: text.trim().slice(0, 80),
      active: [],
      page: 1,
      pageSize: clampLimit(limit),
      sort: { field: "name", desc: false },
    });
    return page.items.map(toHealthcareServiceOption);
  };

export type SearchHealthcareServiceOptions = ReturnType<typeof searchHealthcareServiceOptionsUseCase>;
