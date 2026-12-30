import type { StayPlace } from "@/modules/shared/entities/admission";

/** A ward, room or bed with who is in it now (a bed has at most one patient). */
export interface BedRow extends StayPlace {
  /** Who is in it now: the patient, the stay (Encounter), since when and for how many minutes (worked out on the server). */
  occupant: { patientId: string; name: string; encounterId: string; since: string; minutes: number } | null;
  /** A bed inside a room: it is listed under the room only, since the room is given to a patient whole. */
  inRoom: boolean;
}

/** The kinds the bed board can be filtered by (read from the address, so only these are accepted). */
export const BED_FILTER_STATES = ["free", "occupied", "unavailable"] as const;
