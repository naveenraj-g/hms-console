import type { Actor } from "@/modules/shared/entities/auth/actor";
import type { Schedule, TScheduleForm } from "../../../entities/schedule";
import type { SchedulesService } from "../../domain/schedules.service";
import { normaliseSchedule } from "./normalise-schedule";

/** Creates a schedule (see `normaliseSchedule` for the rules applied first). */
export const createScheduleUseCase =
  (service: SchedulesService) =>
  (actor: Actor, command: TScheduleForm): Promise<Schedule> =>
    service.create(actor, normaliseSchedule(command));

export type CreateSchedule = ReturnType<typeof createScheduleUseCase>;
