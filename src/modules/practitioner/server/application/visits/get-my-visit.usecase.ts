import type { Actor } from "@/modules/shared/entities/auth/actor";
import type { Visit } from "../../../entities/chart";
import type { VisitsService } from "../../domain/visits.service";

/** One appointment, only when it is this practitioner's (`practitionerId` comes from `GetMe`). */
export const getMyVisitUseCase =
  (service: VisitsService) =>
  async (actor: Actor, practitionerId: string, id: string): Promise<Visit | null> => {
    // A FHIR id only: anything else never reaches a search.
    if (!/^[A-Za-z0-9\-.]{1,64}$/.test(id)) return null;
    return service.findVisit(actor, practitionerId, id);
  };

export type GetMyVisit = ReturnType<typeof getMyVisitUseCase>;
