import type { Actor } from "@/modules/shared/entities/auth/actor";
import type { Doctor, VisitsService } from "../../domain/visits.service";

/** The practitioner record linked to the signed-in user, or null when the account has none. */
export const getMeUseCase =
  (service: VisitsService) =>
  (actor: Actor): Promise<Doctor | null> =>
    service.findMe(actor);

export type GetMe = ReturnType<typeof getMeUseCase>;
