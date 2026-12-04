import type { Actor } from "@/modules/shared/entities/auth/actor";
import type { SchedulesService } from "../../domain/schedules.service";

/** Deletes a schedule. The FHIR server decides whether it may go (for example it refuses while others point at it). */
export const deleteScheduleUseCase =
  (service: SchedulesService) =>
  (actor: Actor, id: string): Promise<void> =>
    service.delete(actor, id);

export type DeleteSchedule = ReturnType<typeof deleteScheduleUseCase>;
