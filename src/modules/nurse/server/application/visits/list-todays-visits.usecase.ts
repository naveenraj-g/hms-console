import type { Actor } from "@/modules/shared/entities/auth/actor";
import { clinicClock } from "@/modules/shared/entities/datetime";
import type { TodaysVisits } from "../../../entities/visit";
import type { VisitsService } from "../../domain/visits.service";

/** Today's appointments at the clinic (IST), in the order the patients came. */
export const listTodaysVisitsUseCase =
  (service: VisitsService) =>
  async (actor: Actor, now: Date): Promise<TodaysVisits> => {
    const today = clinicClock.day(now.getTime());
    const since = new Date(`${today}T00:00:00+05:30`).toISOString();
    const all = await service.listSince(actor, since);
    // The search has no upper bound (a repeated date filter is not relied on): later days are dropped here.
    return { today, visits: all.filter((visit) => clinicClock.day(visit.start) === today) };
  };

export type ListTodaysVisits = ReturnType<typeof listTodaysVisitsUseCase>;
