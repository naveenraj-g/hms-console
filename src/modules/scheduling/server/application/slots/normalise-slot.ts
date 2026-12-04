import { ValidationError } from "@/modules/shared/server/errors";
import type { TSlotForm } from "../../../entities/slot";

/** Business rules applied on create and update: a slot belongs to a schedule (a link to one) and ends after it starts. */
export function normaliseSlot(command: TSlotForm): TSlotForm {
  if (!command.schedule.reference.startsWith("Schedule/")) {
    throw new ValidationError("A schedule is required", { "schedule.reference": ["validation.required"] });
  }
  if (!(Date.parse(command.end) > Date.parse(command.start))) {
    throw new ValidationError("The end must be after the start", { end: ["validation.periodOrder"] });
  }
  return command;
}
