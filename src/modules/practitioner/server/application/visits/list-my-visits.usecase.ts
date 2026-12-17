import type { Actor } from "@/modules/shared/entities/auth/actor";
import { clinicDay, type Visit } from "../../../entities/chart";
import type { VisitsService } from "../../domain/visits.service";

export interface MyVisits {
  visits: Visit[];
  /** The clinic's date now (YYYY-MM-DD), which splits today, upcoming and past. */
  today: string;
}

/** `practitionerId` is the caller's own (from `GetMe`), never something the browser sent. */
export const listMyVisitsUseCase =
  (service: VisitsService) =>
  async (actor: Actor, practitionerId: string, now: Date): Promise<MyVisits> => {
    const today = clinicDay(now.getTime());
    // The start of today at the clinic (IST), as a UTC instant.
    const visits = await service.listVisits(actor, practitionerId, new Date(`${today}T00:00:00+05:30`).toISOString());
    return { visits, today };
  };

export type ListMyVisits = ReturnType<typeof listMyVisitsUseCase>;
