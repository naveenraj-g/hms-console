import type { Actor } from "@/modules/shared/entities/auth/actor";
import type { HealthcareService } from "../../../entities/healthcare-service";
import type { HealthcareServicesService, ListHealthcareServicesQuery } from "../../domain/healthcare-services.service";
import type { Page } from "../../domain/organizations.service";
import { MAX_PAGE_SIZE } from "../organizations/list-organizations.usecase";

/** Lists services; the search text is trimmed and the page and page size are kept within bounds. */
export const listHealthcareServicesUseCase =
  (service: HealthcareServicesService) =>
  (actor: Actor, query: ListHealthcareServicesQuery): Promise<Page<HealthcareService>> =>
    service.list(actor, {
      ...query,
      search: query.search.trim(),
      page: Math.max(1, Math.floor(query.page)),
      pageSize: Math.min(MAX_PAGE_SIZE, Math.max(1, Math.floor(query.pageSize))),
    });

export type ListHealthcareServices = ReturnType<typeof listHealthcareServicesUseCase>;
