import type { Actor } from "@/modules/shared/entities/auth/actor";
import { clampLimit } from "@/modules/shared/server/fhir/resource-service";
import type { PatientsService } from "../../domain/patients.service";
import { toPatientOption, type PatientOption } from "../../interface-adapters/patients/patient.option";

/** The first patients matching the typed text, as links for a "pick one" field. */
export const searchPatientOptionsUseCase =
  (service: PatientsService) =>
  async (actor: Actor, text: string, limit = 20): Promise<PatientOption[]> => {
    const page = await service.list(actor, {
      search: text.trim().slice(0, 80),
      filters: {},
      page: 1,
      pageSize: clampLimit(limit),
      sort: { field: "name", desc: false },
    });
    return page.items.map(toPatientOption);
  };

export type SearchPatientOptions = ReturnType<typeof searchPatientOptionsUseCase>;
