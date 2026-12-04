import type { Schedule, ScheduleRow } from "../../../entities/schedule";

const label = (concept?: { coding: { display: string; code: string }[]; text: string }) => concept?.coding[0]?.display || concept?.coding[0]?.code || concept?.text || "";

/** A short name for messages: who or what the schedule is for. */
export const scheduleLabel = (schedule: Pick<Schedule, "actors" | "id">) =>
  schedule.actors.map((actor) => actor.display || actor.reference).filter(Boolean).join(", ") || schedule.id;

/** A Schedule as a table row: plain strings the UI can render directly. */
export function toScheduleRow(schedule: Schedule): ScheduleRow {
  return {
    id: schedule.id,
    actors: scheduleLabel(schedule),
    serviceType: label(schedule.serviceTypes[0]),
    specialty: label(schedule.specialties[0]),
    horizonEnd: schedule.planningHorizon.end,
    active: schedule.active,
    lastUpdated: schedule.lastUpdated ?? "",
  };
}
