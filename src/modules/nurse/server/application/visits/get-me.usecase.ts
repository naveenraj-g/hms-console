import type { Actor } from "@/modules/shared/entities/auth/actor";
import type { VisitsService } from "../../domain/visits.service";

/** The nurse's own Practitioner record; null when her account is not linked to one (the app then shows a notice and records nothing). */
export const getMeUseCase =
  (service: VisitsService) =>
  (actor: Actor): Promise<{ id: string } | null> =>
    service.me(actor);

export type GetMe = ReturnType<typeof getMeUseCase>;
