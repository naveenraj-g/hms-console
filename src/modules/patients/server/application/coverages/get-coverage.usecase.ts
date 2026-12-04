import type { Actor } from "@/modules/shared/entities/auth/actor";
import type { Coverage } from "../../../entities/coverage";
import type { CoveragesService } from "../../domain/coverages.service";

/** One coverage by id (NOT_FOUND when it does not exist). */
export const getCoverageUseCase =
  (service: CoveragesService) =>
  (actor: Actor, id: string): Promise<Coverage> =>
    service.get(actor, id);

export type GetCoverage = ReturnType<typeof getCoverageUseCase>;
