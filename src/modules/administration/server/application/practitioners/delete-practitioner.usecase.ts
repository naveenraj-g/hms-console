import type { Actor } from "@/modules/shared/entities/auth/actor";
import type { PractitionersService } from "../../domain/practitioners.service";

/** Deletes a practitioner. The FHIR server decides whether it may go (for example it refuses while others point at it). */
export const deletePractitionerUseCase =
  (service: PractitionersService) =>
  (actor: Actor, id: string): Promise<void> =>
    service.delete(actor, id);

export type DeletePractitioner = ReturnType<typeof deletePractitionerUseCase>;
