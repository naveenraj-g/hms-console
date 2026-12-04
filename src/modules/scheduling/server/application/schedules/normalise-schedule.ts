import { ValidationError } from "@/modules/shared/server/errors";
import type { TScheduleForm } from "../../../entities/schedule";

/** Business rules applied on create and update: a schedule is for at least one person, place or device (a link to it). */
export function normaliseSchedule(command: TScheduleForm): TScheduleForm {
  if (!command.actors.some((actor) => actor.reference.trim())) {
    throw new ValidationError("An actor is required", { "actors.0.reference": ["validation.required"] });
  }
  return command;
}
