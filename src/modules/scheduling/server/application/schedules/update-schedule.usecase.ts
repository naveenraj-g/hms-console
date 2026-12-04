import type { Actor } from "@/modules/shared/entities/auth/actor";
import type { Schedule, TScheduleForm } from "../../../entities/schedule";
import type { SchedulesService } from "../../domain/schedules.service";
import { normaliseSchedule } from "./normalise-schedule";

/** Updates a schedule with everything the form holds; elements left empty are removed from the record. */
export const updateScheduleUseCase =
  (service: SchedulesService) =>
  (actor: Actor, id: string, command: TScheduleForm): Promise<Schedule> =>
    service.update(actor, id, normaliseSchedule(command));

export type UpdateSchedule = ReturnType<typeof updateScheduleUseCase>;
