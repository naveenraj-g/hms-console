import type { Actor } from "@/modules/shared/entities/auth/actor";
import type { Slot, TSlotForm } from "../../../entities/slot";
import type { SlotsService } from "../../domain/slots.service";
import { normaliseSlot } from "./normalise-slot";

/** Creates a slot (see `normaliseSlot` for the rules applied first). */
export const createSlotUseCase =
  (service: SlotsService) =>
  (actor: Actor, command: TSlotForm): Promise<Slot> =>
    service.create(actor, normaliseSlot(command));

export type CreateSlot = ReturnType<typeof createSlotUseCase>;
