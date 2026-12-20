import type { Actor } from "@/modules/shared/entities/auth/actor";
import type { NurseVisit } from "../../../entities/visit";
import type { VisitsService } from "../../domain/visits.service";

export const getVisitUseCase =
  (service: VisitsService) =>
  async (actor: Actor, id: string): Promise<NurseVisit | null> => {
    // A FHIR id only: anything else never reaches a search.
    if (!/^[A-Za-z0-9\-.]{1,64}$/.test(id)) return null;
    return service.find(actor, id);
  };

export type GetVisit = ReturnType<typeof getVisitUseCase>;
