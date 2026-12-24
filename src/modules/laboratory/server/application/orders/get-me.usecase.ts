import type { Actor } from "@/modules/shared/entities/auth/actor";
import type { LabOrdersService } from "../../domain/orders.service";

/** The technician's own Practitioner record; null when the account is not linked (the desk then shows a notice and records nothing). */
export const getMeUseCase =
  (service: LabOrdersService) =>
  (actor: Actor): Promise<{ id: string } | null> =>
    service.me(actor);

export type GetMe = ReturnType<typeof getMeUseCase>;
