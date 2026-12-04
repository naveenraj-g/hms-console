import type { Actor } from "@/modules/shared/entities/auth/actor";
import { boundedQuery, type ListQuery, type Page } from "@/modules/shared/server/fhir/resource-service";
import type { Coverage } from "../../../entities/coverage";
import type { CoveragesService, CoverageSortField } from "../../domain/coverages.service";

/** Lists coverages; the search text is trimmed and the page and page size are kept within bounds. */
export const listCoveragesUseCase =
  (service: CoveragesService) =>
  (actor: Actor, query: ListQuery<CoverageSortField>): Promise<Page<Coverage>> =>
    service.list(actor, boundedQuery(query));

export type ListCoverages = ReturnType<typeof listCoveragesUseCase>;
