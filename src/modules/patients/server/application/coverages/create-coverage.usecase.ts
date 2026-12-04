import type { Actor } from "@/modules/shared/entities/auth/actor";
import type { Coverage, TCoverageForm } from "../../../entities/coverage";
import type { CoveragesService } from "../../domain/coverages.service";
import { normaliseCoverage } from "./normalise-coverage";

/** Creates a coverage (see `normaliseCoverage` for the rules applied first). */
export const createCoverageUseCase =
  (service: CoveragesService) =>
  (actor: Actor, command: TCoverageForm): Promise<Coverage> =>
    service.create(actor, normaliseCoverage(command));

export type CreateCoverage = ReturnType<typeof createCoverageUseCase>;
