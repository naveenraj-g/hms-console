import type { Actor } from "@/modules/shared/entities/auth/actor";
import type { Schedule } from "../../../entities/schedule";
import type { SchedulesService } from "../../domain/schedules.service";

/** One schedule by id (NOT_FOUND when it does not exist). */
export const getScheduleUseCase =
  (service: SchedulesService) =>
  (actor: Actor, id: string): Promise<Schedule> =>
    service.get(actor, id);

export type GetSchedule = ReturnType<typeof getScheduleUseCase>;
