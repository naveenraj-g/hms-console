/**
 * One colour per kind of status, so the same word looks the same on every screen:
 * green = good or done, blue = planned, orange = waiting or needs attention,
 * yellow = paused, red = stopped or wrong, grey = no longer in use.
 */
export type StatusTone = "success" | "info" | "warning" | "caution" | "danger" | "neutral";

const TONES: Record<string, StatusTone> = {
  // good or done
  active: "success",
  current: "success",
  fulfilled: "success",
  completed: "success",
  final: "success",
  available: "success",
  true: "success",
  finished: "success",
  resulted: "success",
  // planned
  planned: "info",
  accepted: "info",
  routine: "neutral",
  collected: "info",
  scanned: "info",
  performed: "info",
  stat: "danger",
  urgent: "warning",
  declined: "danger",
  stopped: "neutral",
  confirmed: "success",
  "in-progress": "warning",
  booked: "info",
  upcoming: "info",
  proposed: "info",
  pending: "info",
  // waiting or needs attention
  arrived: "warning",
  "checked-in": "warning",
  amended: "warning",
  preliminary: "warning",
  // paused
  suspended: "caution",
  waitlist: "caution",
  "on-hold": "caution",
  // stopped or wrong
  cancelled: "danger",
  noshow: "danger",
  rejected: "danger",
  deceased: "danger",
  "entered-in-error": "danger",
  // no longer in use
  inactive: "neutral",
  superseded: "neutral",
  false: "neutral",
};

/** The tone for a FHIR status or a yes/no; anything unknown is grey. */
export function statusTone(status: string | boolean | null | undefined): StatusTone {
  if (status === null || status === undefined) return "neutral";
  return TONES[String(status)] ?? "neutral";
}
