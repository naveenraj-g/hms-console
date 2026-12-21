import type { Actor } from "@/modules/shared/entities/auth/actor";
import type { Lifestyle } from "@/modules/shared/entities/lifestyle";
import type { VisitLifestyleService } from "../../domain/lifestyle.service";

/** The lifestyle entries the nurse took for an appointment, newest first. */
export const getVisitLifestyleUseCase =
  (service: VisitLifestyleService) =>
  (actor: Actor, appointmentId: string): Promise<Lifestyle> =>
    service.get(actor, appointmentId);
export type GetVisitLifestyle = ReturnType<typeof getVisitLifestyleUseCase>;

/** One entry with its FHIR Observations, for the quick view. */
export const viewVisitEntryUseCase =
  (service: VisitLifestyleService) =>
  (actor: Actor, appointmentId: string, entryId: string) =>
    service.view(actor, appointmentId, entryId);
export type ViewVisitEntry = ReturnType<typeof viewVisitEntryUseCase>;
