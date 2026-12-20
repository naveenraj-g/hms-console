import type { Actor } from "@/modules/shared/entities/auth/actor";
import type { Vitals } from "../../../entities/vitals";
import type { VitalsService } from "../../domain/vitals.service";

export const getVitalsUseCase =
  (service: VitalsService) =>
  (actor: Actor, appointmentId: string): Promise<Vitals> =>
    service.get(actor, appointmentId);

export type GetVitals = ReturnType<typeof getVitalsUseCase>;
