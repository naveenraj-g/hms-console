import type { Actor } from "@/modules/shared/entities/auth/actor";
import type { Slot } from "../../../entities/slot";
import type { SlotsService } from "../../domain/slots.service";

/** One slot by id (NOT_FOUND when it does not exist). */
export const getSlotUseCase =
  (service: SlotsService) =>
  (actor: Actor, id: string): Promise<Slot> =>
    service.get(actor, id);

export type GetSlot = ReturnType<typeof getSlotUseCase>;
