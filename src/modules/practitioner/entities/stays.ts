import type { Admission } from "@/modules/shared/entities/admission";
import { matchesList } from "@/modules/shared/entities/table/url-filters";

/** The doctor's inpatient list has two tabs: who is in the hospital now, and every other stay. */
export const STAY_PERIODS = ["progress", "past"] as const;
export type StayPeriod = (typeof STAY_PERIODS)[number];

/** The statuses a past stay can have (asked for but not yet admitted, over, or called off). */
export const STAY_PAST_STATUSES = ["planned", "finished", "cancelled"] as const;

/** Where a stay belongs: "progress" while the patient is in the hospital, "past" for every other status. */
export const stayPeriodOf = (stay: Admission): StayPeriod => (stay.status === "in-progress" ? "progress" : "past");

export const countByStayPeriod = (stays: Admission[]): Record<StayPeriod, number> => ({
  progress: stays.filter((stay) => stayPeriodOf(stay) === "progress").length,
  past: stays.filter((stay) => stayPeriodOf(stay) === "past").length,
});

/** The stays of the chosen tab (newest first, as they arrive), and in the past tab only the statuses chosen in the filter. */
export function filterStays(stays: Admission[], period: StayPeriod, status: string[]): Admission[] {
  return stays.filter((stay) => stayPeriodOf(stay) === period && (period === "progress" || matchesList(stay.status, status)));
}
