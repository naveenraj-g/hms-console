import type { Actor } from "@/modules/shared/entities/auth/actor";
import { boundedQuery, type ListQuery, type Page } from "@/modules/shared/server/fhir/resource-service";
import type { Schedule } from "../../../entities/schedule";
import type { SchedulesService, ScheduleSortField } from "../../domain/schedules.service";

/** Lists schedules; the search text is trimmed and the page and page size are kept within bounds. */
export const listSchedulesUseCase =
  (service: SchedulesService) =>
  (actor: Actor, query: ListQuery<ScheduleSortField>): Promise<Page<Schedule>> =>
    service.list(actor, boundedQuery(query));

export type ListSchedules = ReturnType<typeof listSchedulesUseCase>;
