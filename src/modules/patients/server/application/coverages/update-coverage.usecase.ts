import type { Actor } from "@/modules/shared/entities/auth/actor";
import type { Coverage, TCoverageForm } from "../../../entities/coverage";
import type { CoveragesService } from "../../domain/coverages.service";
import { normaliseCoverage } from "./normalise-coverage";

/** Updates a coverage with everything the form holds; elements left empty are removed from the record. */
export const updateCoverageUseCase =
  (service: CoveragesService) =>
  (actor: Actor, id: string, command: TCoverageForm): Promise<Coverage> =>
    service.update(actor, id, normaliseCoverage(command));

export type UpdateCoverage = ReturnType<typeof updateCoverageUseCase>;
