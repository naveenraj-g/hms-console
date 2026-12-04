import type { Actor } from "@/modules/shared/entities/auth/actor";
import type { Organization } from "../../../entities/organization";
import type { ListOrganizationsQuery, OrganizationsService, Page } from "../../domain/organizations.service";

/** The most rows one request may ask for, whatever the caller sends. */
export const MAX_PAGE_SIZE = 100;

/**
 * Lists organizations. The use case is a function that receives its dependency (built by the container),
 * so a test can pass a fake service without any container.
 */
export const listOrganizationsUseCase =
  (service: OrganizationsService) =>
  (actor: Actor, query: ListOrganizationsQuery): Promise<Page<Organization>> =>
    service.list(actor, {
      ...query,
      search: query.search.trim(),
      page: Math.max(1, Math.floor(query.page)),
      pageSize: Math.min(MAX_PAGE_SIZE, Math.max(1, Math.floor(query.pageSize))),
    });

export type ListOrganizations = ReturnType<typeof listOrganizationsUseCase>;
