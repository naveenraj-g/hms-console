import type { Actor } from "@/modules/shared/entities/auth/actor";
import type { SlotsService } from "../../domain/slots.service";

/** Deletes a slot. The FHIR server decides whether it may go (for example it refuses while others point at it). */
export const deleteSlotUseCase =
  (service: SlotsService) =>
  (actor: Actor, id: string): Promise<void> =>
    service.delete(actor, id);

export type DeleteSlot = ReturnType<typeof deleteSlotUseCase>;
