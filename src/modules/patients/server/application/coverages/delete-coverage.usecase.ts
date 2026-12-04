import type { Actor } from "@/modules/shared/entities/auth/actor";
import type { CoveragesService } from "../../domain/coverages.service";

/** Deletes a coverage. The FHIR server decides whether it may go (for example it refuses while others point at it). */
export const deleteCoverageUseCase =
  (service: CoveragesService) =>
  (actor: Actor, id: string): Promise<void> =>
    service.delete(actor, id);

export type DeleteCoverage = ReturnType<typeof deleteCoverageUseCase>;
