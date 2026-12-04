import type { Actor } from "@/modules/shared/entities/auth/actor";
import { NotFoundError } from "@/modules/shared/server/errors";
import { ADDRESS_KEYS, IDENTIFIER_KEYS, TELECOM_KEYS, elements } from "@/modules/shared/server/fhir/field-map";
import { toFhirJson } from "@/modules/shared/server/fhir/fhir-json";
import type { ResourceView } from "@/modules/shared/server/fhir/resource-service";
import type { GraphQLClient } from "@/modules/shared/server/graphql";
import { HIERARCHY_PAGE_SIZE, type HierarchyContext, type HierarchyPage } from "@/modules/shared/entities/hierarchy";
import type { DependencyMode, DependencyReport } from "@/modules/shared/entities/hierarchy";
import { findDependencies, type DependencyProbe } from "@/modules/shared/server/fhir/dependencies";
import { DESCENDANT_PAGE, MAX_DESCENDANTS, idFromReference, nextOffset, orderAncestors, withChildCounts } from "@/modules/shared/server/fhir/hierarchy";
import { canContainLocations, type Location, type LocationTreeNode } from "../../../entities/location";
import type { ListLocationsQuery, LocationCommand, LocationsService } from "../../domain/locations.service";
import type { Page } from "../../domain/organizations.service";
import { createLocation, deleteLocation, getLocation, locationContext, searchLocationChain, searchLocationChildren, searchLocationDescendants, searchLocations, updateLocation } from "./location.documents";
import { toFhirInput, toFhirPatch, toFhirSort, toLocation, toLocationTreeNode } from "./location.mapper";

/**
 * Where FHIR errors that name an element land on the form (FHIR path without the resource type, `*` = list
 * index, carried into the form path in order). Anything not listed is shown above the form instead.
 */
const FIELD_MAP: Record<string, string> = {
  name: "name",
  status: "status",
  mode: "mode",
  description: "description",
  availabilityExceptions: "availabilityExceptions",
  "alias.*": "aliases.*.value",
  operationalStatus: "operationalStatus",
  "operationalStatus.code": "operationalStatus",
  "operationalStatus.system": "operationalStatus",
  "type.*": "types.*",
  "type.*.text": "types.*",
  "type.*.coding.*": "types.*",
  "type.*.coding.*.code": "types.*",
  physicalType: "physicalType",
  "physicalType.coding.*.code": "physicalType",
  ...elements("identifier.*", "identifiers.*", IDENTIFIER_KEYS),
  "identifier.*.type": "identifiers.*.type",
  ...elements("telecom.*", "telecoms.*", TELECOM_KEYS),
  ...elements("address", "address", ADDRESS_KEYS),
  "address.line": "address.line",
  "address.line.*": "address.line",
  ...elements("position", "position", ["latitude", "longitude", "altitude"]),
  managingOrganization: "managingOrganization.reference",
  "managingOrganization.reference": "managingOrganization.reference",
  partOf: "partOf.reference",
  "partOf.reference": "partOf.reference",
  ...elements("hoursOfOperation.*", "hours.*", ["daysOfWeek", "allDay", "openingTime", "closingTime"]),
  "hoursOfOperation.*.daysOfWeek.*": "hours.*.daysOfWeek",
  "endpoint.*": "endpoints.*.reference",
  "endpoint.*.reference": "endpoints.*.reference",
};

/** Locations from the FHIR gateway over GraphQL: knows the documents and the FHIR mapping, nothing about pages or forms. */
export class LocationsGraphqlService implements LocationsService {
  constructor(private readonly gateway: GraphQLClient) {}

  async list(actor: Actor, query: ListLocationsQuery): Promise<Page<Location>> {
    const data = await this.gateway.execute(
      searchLocations({
        // Matches anywhere in the name ("contains"), not only the start.
        params: query.search ? [{ name: "name:contains", value: query.search }] : undefined,
        // Several statuses separated by a comma mean "any of them" in FHIR search.
        status: query.statuses.length > 0 ? query.statuses.join(",") : undefined,
        count: query.pageSize,
        offset: (query.page - 1) * query.pageSize,
        sort: toFhirSort(query.sort),
      }),
      actor,
    );
    const result = data.searchFhirLocations;
    return { items: result.locations.map(toLocation), total: result.total ?? result.locations.length };
  }

  async get(actor: Actor, id: string): Promise<Location> {
    const data = await this.gateway.execute(getLocation(id), actor);
    if (!data.getFhirLocation) throw new NotFoundError();
    return toLocation(data.getFhirLocation);
  }

  async view(actor: Actor, id: string): Promise<ResourceView<Location>> {
    const data = await this.gateway.execute(getLocation(id), actor);
    const node = data.getFhirLocation;
    if (!node) throw new NotFoundError();
    return { entity: toLocation(node), fhir: toFhirJson("Location", node) };
  }

  async create(actor: Actor, command: LocationCommand): Promise<Location> {
    const data = await this.gateway.execute(createLocation(toFhirInput(command)), actor, { fieldMap: FIELD_MAP });
    return toLocation(data.createFhirLocation);
  }

  async createFromFhir(actor: Actor, resource: Record<string, unknown>): Promise<Location> {
    // No field map: the FHIR server's errors keep their element paths (there is no form to put them on).
    const data = await this.gateway.execute(createLocation(resource), actor);
    return toLocation(data.createFhirLocation);
  }

  async update(actor: Actor, id: string, command: LocationCommand): Promise<Location> {
    const data = await this.gateway.execute(updateLocation(id, toFhirPatch(command)), actor, { fieldMap: FIELD_MAP });
    return toLocation(data.updateFhirLocation);
  }

  async delete(actor: Actor, id: string): Promise<void> {
    await this.gateway.execute(deleteLocation(id), actor);
  }

  /** Nothing is inside a bed, so beds are not asked how many children they have. */
  private withCounts(actor: Actor, nodes: LocationTreeNode[]): Promise<LocationTreeNode[]> {
    return withChildCounts(this.gateway, actor, { searchField: "searchFhirLocations", type: "Location" }, nodes, (node) => !canContainLocations(node.physicalTypeCode));
  }

  async listChildren(actor: Actor, parentId: string | null, offset: number): Promise<HierarchyPage<LocationTreeNode>> {
    const data = await this.gateway.execute(searchLocationChildren({ parent: parentId ? `Location/${parentId}` : null, count: HIERARCHY_PAGE_SIZE, offset }), actor);
    const result = data.searchFhirLocations;
    const nodes = await this.withCounts(actor, result.locations.map(toLocationTreeNode));
    const total = result.total ?? offset + nodes.length;
    return { nodes, total, nextOffset: nextOffset(offset, nodes.length, total) };
  }

  async getContext(actor: Actor, id: string): Promise<HierarchyContext<Location, LocationTreeNode>> {
    const data = await this.gateway.execute(locationContext({ id, count: HIERARCHY_PAGE_SIZE, offset: 0 }), actor);
    if (!data.record) throw new NotFoundError();
    const parentId = idFromReference(data.record.partOf?.reference, "Location");
    const ancestors = orderAncestors(parentId, (data.chain.includedLocations ?? []).map(toLocationTreeNode));
    const children = await this.withCounts(actor, data.children.locations.map(toLocationTreeNode));
    const total = data.children.total ?? children.length;
    return {
      entity: toLocation(data.record),
      fhir: toFhirJson("Location", data.record),
      ancestors,
      children: { nodes: children, total, nextOffset: nextOffset(0, children.length, total) },
    };
  }

  async ancestorIds(actor: Actor, id: string): Promise<string[]> {
    const data = await this.gateway.execute(searchLocationChain(id), actor);
    const result = data.searchFhirLocations;
    const self = result.locations[0];
    if (!self) throw new NotFoundError();
    const parentId = idFromReference(self.partOf?.reference, "Location");
    return orderAncestors(parentId, (result.includedLocations ?? []).map(toLocationTreeNode)).map((node) => node.id);
  }

  async descendantIds(actor: Actor, id: string): Promise<{ ids: string[]; truncated: boolean }> {
    const ids: string[] = [];
    let offset = 0;
    for (;;) {
      const data = await this.gateway.execute(searchLocationDescendants({ id, count: DESCENDANT_PAGE, offset }), actor);
      const result = data.searchFhirLocations;
      ids.push(...result.locations.map((location) => location.id));
      offset += result.locations.length;
      const total = result.total ?? offset;
      if (result.locations.length === 0 || offset >= total) return { ids, truncated: false };
      if (ids.length >= MAX_DESCENDANTS) return { ids, truncated: true };
    }
  }

  async dependencies(actor: Actor, id: string, mode: DependencyMode): Promise<DependencyReport> {
    const ref = `Location/${id}`;
    const active = mode === "deactivate";
    const named = (path: string) => (node: { id: string; name?: string | null }) => ({ id: node.id, name: node.name ?? node.id, href: `${path}/${node.id}` });
    const probes: DependencyProbe[] = [
      { kind: "child", searchField: "searchFhirLocations", listField: "locations", selection: "id name", params: [{ name: "partof", value: ref }, ...(active ? [{ name: "status", value: "active" }] : [])], toItem: named("/administration/locations") },
      { kind: "service", searchField: "searchFhirHealthcareServices", listField: "healthcareServices", selection: "id name", params: [{ name: "location", value: ref }, ...(active ? [{ name: "active", value: "true" }] : [])], toItem: named("/administration/healthcare-services") },
      // This app has no page for a schedule, so it is named but not linked.
      { kind: "schedule", searchField: "searchFhirSchedules", listField: "schedules", selection: "id comment", params: [{ name: "actor", value: ref }, ...(active ? [{ name: "active", value: "true" }] : [])], toItem: (node) => ({ id: node.id, name: node.comment ?? node.id }) },
    ];
    const [record, groups] = await Promise.all([this.gateway.execute(getLocation(id), actor), findDependencies(this.gateway, actor, probes)]);
    if (!record.getFhirLocation) throw new NotFoundError();
    const bed = toLocation(record.getFhirLocation);
    // A bed with a patient in it cannot be switched off or removed, whatever else points at it.
    return { groups: [...(bed.operationalStatus.code === "O" ? [{ kind: "occupiedBed", total: 1, items: [{ id: bed.id, name: bed.name, href: `/administration/locations/${bed.id}` }] }] : []), ...groups] };
  }
}
