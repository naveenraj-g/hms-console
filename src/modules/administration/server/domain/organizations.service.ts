import type { ResourceView } from "@/modules/shared/server/fhir/resource-service";
import type { Actor } from "@/modules/shared/entities/auth/actor";
import type { DependencyCheckable, HierarchyTree } from "@/modules/shared/server/fhir/hierarchy";
import type { Organization, OrganizationTreeNode, TOrganizationForm } from "../../entities/organization";

/** A page of results and how many there are in total, across all pages. */
export interface Page<T> {
  items: T[];
  total: number;
}

export type OrganizationSortField = "name" | "lastUpdated";

export interface ListOrganizationsQuery {
  /** Matches anywhere in the name. */
  search: string;
  /** Undefined means both. */
  active?: boolean;
  /** 1-based. */
  page: number;
  pageSize: number;
  sort?: { field: OrganizationSortField; desc: boolean };
}

/** What a user can set on an organization: the same model the form edits. */
export type OrganizationCommand = TOrganizationForm;

/**
 * What the application needs from the Organization data (the "port"). The implementation lives in
 * infrastructure (today: the FHIR gateway over GraphQL), and tests use a fake. There is no organisation
 * id anywhere: the tenant comes from the actor's token, on the gateway.
 */
export interface OrganizationsService extends HierarchyTree<OrganizationTreeNode>, DependencyCheckable {
  list(actor: Actor, query: ListOrganizationsQuery): Promise<Page<Organization>>;
  /** One organization by id. Throws NOT_FOUND when it does not exist (or belongs to another tenant). */
  get(actor: Actor, id: string): Promise<Organization>;
  /** One record for the quick-view drawer: the entity and its FHIR JSON, from one read. */
  view(actor: Actor, id: string): Promise<ResourceView<Organization>>;
  create(actor: Actor, command: OrganizationCommand): Promise<Organization>;
  /** Creates an organization from a FHIR R4 resource as it is (already checked to be an Organization, without `id` and `meta`). */
  createFromFhir(actor: Actor, resource: Record<string, unknown>): Promise<Organization>;
  /** Replaces what the form edits; elements left empty are removed from the record. */
  update(actor: Actor, id: string, command: OrganizationCommand): Promise<Organization>;
  delete(actor: Actor, id: string): Promise<void>;
}
