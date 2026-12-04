import type { Actor } from "@/modules/shared/entities/auth/actor";
import { boundedQuery, type ListQuery, type Page } from "@/modules/shared/server/fhir/resource-service";
import type { Practitioner } from "../../../entities/practitioner";
import type { PractitionersService, PractitionerSortField } from "../../domain/practitioners.service";

/** Lists practitioners; the search text is trimmed and the page and page size are kept within bounds. */
export const listPractitionersUseCase =
  (service: PractitionersService) =>
  (actor: Actor, query: ListQuery<PractitionerSortField>): Promise<Page<Practitioner>> =>
    service.list(actor, boundedQuery(query));

export type ListPractitioners = ReturnType<typeof listPractitionersUseCase>;
