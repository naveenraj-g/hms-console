import type { Actor } from "@/modules/shared/entities/auth/actor";
import type { EntryView, LifestyleService } from "../../domain/lifestyle.service";

/** One entry of a visit with its FHIR Observations (the quick view). */
export const viewEntryUseCase =
  (service: LifestyleService) =>
  (actor: Actor, appointmentId: string, entryId: string): Promise<EntryView> =>
    service.view(actor, appointmentId, entryId);

export type ViewEntry = ReturnType<typeof viewEntryUseCase>;
