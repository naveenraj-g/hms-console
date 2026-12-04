import "server-only";

import { getActor } from "@/modules/shared/server/auth/actor";
import type { Schedule, TScheduleForm, TScheduleUpdate } from "../../../entities/schedule";
import { scheduling } from "../../di";
import { scheduleLabel } from "./schedule.presenter";

/** Entry point for the create action: validated form in, `{ id, label }` out. */
export async function createScheduleController(form: TScheduleForm): Promise<{ id: string; label: string }> {
  const created = await scheduling("CreateSchedule")(await getActor(), form);
  return { id: created.id, label: scheduleLabel(created) };
}

/** Entry point for the update action: the edited form (with the id) in, `{ id, label }` out. */
export async function updateScheduleController({ id, ...form }: TScheduleUpdate): Promise<{ id: string; label: string }> {
  const updated = await scheduling("UpdateSchedule")(await getActor(), id, form);
  return { id: updated.id, label: scheduleLabel(updated) };
}

/** Entry point for the delete action. */
export async function deleteScheduleController(id: string): Promise<{ id: string }> {
  await scheduling("DeleteSchedule")(await getActor(), id);
  return { id };
}

/** Entry point for the edit page: one schedule, in the shape the form edits. */
export async function getScheduleController(id: string): Promise<Schedule> {
  return scheduling("GetSchedule")(await getActor(), id);
}

/** Entry point for the "create from FHIR JSON" action: the pasted text in, `{ id }` out. */
export async function createScheduleFromJsonController(json: string): Promise<{ id: string }> {
  const created = await scheduling("CreateScheduleFromJson")(await getActor(), json);
  return { id: created.id };
}
