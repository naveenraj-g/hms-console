import type { ResourceView } from "@/modules/shared/server/fhir/resource-service";
import type { Actor } from "@/modules/shared/entities/auth/actor";
import type { DependencyCheckable, HierarchyContextual, HierarchyTree } from "@/modules/shared/server/fhir/hierarchy";
import type { Location, LocationTreeNode, TLocationForm } from "../../entities/location";
import type { Page } from "./organizations.service";

export type LocationSortField = "name" | "lastUpdated";

export interface ListLocationsQuery {
  /** Matches anywhere in the name. */
  search: string;
  /** Statuses to include; empty means all. */
  statuses: string[];
  /** 1-based. */
  page: number;
  pageSize: number;
  sort?: { field: LocationSortField; desc: boolean };
}

/** What a user can set on a location: the same model the form edits. */
export type LocationCommand = TLocationForm;

/** A location as offered in a picker. */
export interface LocationOption {
  /** FHIR reference, "Location/123". */
  reference: string;
  name: string;
  /** Code of the kind of place (`wa`, `ro`...), empty when none: the picker needs it to apply the containment rules. */
  physicalTypeCode: string;
}

/** What the application needs from Location data (the "port"); the tenant comes from the actor's token. */
export interface LocationsService extends HierarchyTree<LocationTreeNode>, HierarchyContextual<LocationTreeNode, Location>, DependencyCheckable {
  list(actor: Actor, query: ListLocationsQuery): Promise<Page<Location>>;
  get(actor: Actor, id: string): Promise<Location>;
  /** One record for the quick-view drawer: the entity and its FHIR JSON, from one read. */
  view(actor: Actor, id: string): Promise<ResourceView<Location>>;
  create(actor: Actor, command: LocationCommand): Promise<Location>;
  /** Creates a record from a FHIR R4 resource as it is (already checked to be a Location, without `id` and `meta`). */
  createFromFhir(actor: Actor, resource: Record<string, unknown>): Promise<Location>;
  /** Replaces what the form edits; elements left empty are removed from the record. */
  update(actor: Actor, id: string, command: LocationCommand): Promise<Location>;
  delete(actor: Actor, id: string): Promise<void>;
}
