import type { Actor } from "@/modules/shared/entities/auth/actor";
import type { BedRow } from "../../entities/beds";

/** The clinic's wards, rooms and beds, and who is in them (the "port"). */
export interface BedsService {
  list(actor: Actor): Promise<BedRow[]>;
  /** Sets a bed's status (v2-0116 code: U free, H housekeeping, C closed, I isolated). */
  setStatus(actor: Actor, placeId: string, code: string): Promise<void>;
}
