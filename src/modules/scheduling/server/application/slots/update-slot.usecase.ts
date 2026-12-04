import type { Actor } from "@/modules/shared/entities/auth/actor";
import type { Slot, TSlotForm } from "../../../entities/slot";
import type { SlotsService } from "../../domain/slots.service";
import { normaliseSlot } from "./normalise-slot";

/** Updates a slot with everything the form holds; elements left empty are removed from the record. */
export const updateSlotUseCase =
  (service: SlotsService) =>
  (actor: Actor, id: string, command: TSlotForm): Promise<Slot> =>
    service.update(actor, id, normaliseSlot(command));

export type UpdateSlot = ReturnType<typeof updateSlotUseCase>;
