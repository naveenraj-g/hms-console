import type { Actor } from "@/modules/shared/entities/auth/actor";
import type { ReadingView, VitalsService } from "../../domain/vitals.service";

/** One reading of a visit with its FHIR Observations (the quick view). */
export const viewReadingUseCase =
  (service: VitalsService) =>
  (actor: Actor, appointmentId: string, readingId: string): Promise<ReadingView> =>
    service.view(actor, appointmentId, readingId);

export type ViewReading = ReturnType<typeof viewReadingUseCase>;
