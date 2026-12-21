import type { Actor } from "@/modules/shared/entities/auth/actor";
import type { Lifestyle, LifestyleValues } from "../../../entities/lifestyle";
import type { LifestyleService } from "../../domain/lifestyle.service";

export const getLifestyleUseCase =
  (service: LifestyleService) =>
  (actor: Actor, appointmentId: string): Promise<Lifestyle> =>
    service.get(actor, appointmentId);
export type GetLifestyle = ReturnType<typeof getLifestyleUseCase>;

/** The patient's newest entry (any visit), used as the starting values of a new one. */
export const getLastLifestyleUseCase =
  (service: LifestyleService) =>
  (actor: Actor, appointmentId: string): Promise<LifestyleValues | null> =>
    service.last(actor, appointmentId);
export type GetLastLifestyle = ReturnType<typeof getLastLifestyleUseCase>;
