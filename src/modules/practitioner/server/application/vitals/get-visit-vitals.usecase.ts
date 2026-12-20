import type { Actor } from "@/modules/shared/entities/auth/actor";
import type { Vitals } from "@/modules/shared/entities/vitals";
import type { VisitVitalsService } from "../../domain/vitals.service";

/** The readings the nurse took for an appointment, newest first. */
export const getVisitVitalsUseCase =
  (service: VisitVitalsService) =>
  (actor: Actor, appointmentId: string): Promise<Vitals> =>
    service.get(actor, appointmentId);

export type GetVisitVitals = ReturnType<typeof getVisitVitalsUseCase>;

/** One reading with its FHIR Observations, for the quick view. */
export const viewVisitReadingUseCase =
  (service: VisitVitalsService) =>
  (actor: Actor, appointmentId: string, readingId: string) =>
    service.view(actor, appointmentId, readingId);

export type ViewVisitReading = ReturnType<typeof viewVisitReadingUseCase>;
