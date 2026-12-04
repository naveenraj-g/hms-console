import type { Actor } from "@/modules/shared/entities/auth/actor";
import { NotFoundError } from "@/modules/shared/server/errors";
import { ADDRESS_KEYS, IDENTIFIER_KEYS, TELECOM_KEYS, elements } from "@/modules/shared/server/fhir/field-map";
import { toFhirJson } from "@/modules/shared/server/fhir/fhir-json";
import type { ResourceView } from "@/modules/shared/server/fhir/resource-service";
import type { GraphQLClient } from "@/modules/shared/server/graphql";
import { HIERARCHY_PAGE_SIZE, type HierarchyPage } from "@/modules/shared/entities/hierarchy";
import type { DependencyMode, DependencyReport } from "@/modules/shared/entities/hierarchy";
import { findDependencies, type DependencyProbe } from "@/modules/shared/server/fhir/dependencies";
import { DESCENDANT_PAGE, MAX_DESCENDANTS, idFromReference, nextOffset, orderAncestors, withChildCounts } from "@/modules/shared/server/fhir/hierarchy";
import type { Organization, OrganizationTreeNode } from "../../../entities/organization";
import type { ListOrganizationsQuery, OrganizationCommand, OrganizationsService, Page } from "../../domain/organizations.service";
import {
  createOrganization,
  deleteOrganization,
  getOrganization,
  searchOrganizationChain,
  searchOrganizationChildren,
  searchOrganizationDescendants,
  searchOrganizations,
  updateOrganization,
} from "./organization.documents";
import { toFhirInput, toFhirPatch, toFhirSort, toOrganization, toOrganizationTreeNode } from "./organization.mapper";

/**
 * Where FHIR errors that name an element (`expression`) go on the form. Keys are FHIR paths without the
 * resource type; list indexes are `*` (and are carried into the form path in order). Anything not listed
 * is shown above the form instead, so a message never lands on a field that is not on screen.
 */
const FIELD_MAP: Record<string, string> = {
  name: "name",
  active: "active",
  "alias.*": "aliases.*.value",
  "type.*": "types.*",
  "type.*.text": "types.*",
  "type.*.coding.*": "types.*",
  "type.*.coding.*.code": "types.*",
  "type.*.coding.*.system": "types.*",
  "endpoint.*": "endpoints.*.reference",
  "endpoint.*.reference": "endpoints.*.reference",
  partOf: "partOf.reference",
  "partOf.reference": "partOf.reference",
  ...elements("identifier.*", "identifiers.*", IDENTIFIER_KEYS),
  "identifier.*.type": "identifiers.*.type",
  "identifier.*.type.coding.*.code": "identifiers.*.type",
  ...elements("telecom.*", "telecoms.*", TELECOM_KEYS),
  ...elements("address.*", "addresses.*", ADDRESS_KEYS),
  "address.*.line.*": "addresses.*.line",
  "address.*.line": "addresses.*.line",
  "contact.*.purpose": "contacts.*.purpose",
  "contact.*.purpose.coding.*.code": "contacts.*.purpose",
  ...elements("contact.*.name", "contacts.*.name", ["use", "text", "family", "given", "prefix", "suffix"]),
  "contact.*.name.given.*": "contacts.*.name.given",
  "contact.*.name.prefix.*": "contacts.*.name.prefix",
  "contact.*.name.suffix.*": "contacts.*.name.suffix",
  ...elements("contact.*.telecom.*", "contacts.*.telecoms.*", TELECOM_KEYS),
  ...elements("contact.*.address", "contacts.*.address", ADDRESS_KEYS),
  "contact.*.address.line.*": "contacts.*.address.line",
  "contact.*.address.line": "contacts.*.address.line",
};

/**
 * Organizations from the FHIR gateway over GraphQL. A service, not a repository: it calls another
 * system. It knows the GraphQL documents and the FHIR mapping, nothing about pages or forms.
 */
export class OrganizationsGraphqlService implements OrganizationsService {
  constructor(private readonly gateway: GraphQLClient) {}

  async list(actor: Actor, query: ListOrganizationsQuery): Promise<Page<Organization>> {
    const data = await this.gateway.execute(
      searchOrganizations({
        // Matches anywhere in the name ("contains"), not only the start.
        params: query.search ? [{ name: "name:contains", value: query.search }] : undefined,
        active: query.active,
        count: query.pageSize,
        offset: (query.page - 1) * query.pageSize,
        sort: toFhirSort(query.sort),
      }),
      actor,
    );
    const result = data.searchFhirOrganizations;
    return { items: result.organizations.map(toOrganization), total: result.total ?? result.organizations.length };
  }

  async get(actor: Actor, id: string): Promise<Organization> {
    const data = await this.gateway.execute(getOrganization(id), actor);
    if (!data.getFhirOrganization) throw new NotFoundError();
    return toOrganization(data.getFhirOrganization);
  }

  async view(actor: Actor, id: string): Promise<ResourceView<Organization>> {
    const data = await this.gateway.execute(getOrganization(id), actor);
    const node = data.getFhirOrganization;
    if (!node) throw new NotFoundError();
    return { entity: toOrganization(node), fhir: toFhirJson("Organization", node) };
  }

  async create(actor: Actor, command: OrganizationCommand): Promise<Organization> {
    const data = await this.gateway.execute(createOrganization(toFhirInput(command)), actor, { fieldMap: FIELD_MAP });
    return toOrganization(data.createFhirOrganization);
  }

  async createFromFhir(actor: Actor, resource: Record<string, unknown>): Promise<Organization> {
    // No field map: the FHIR server's errors keep their element paths (there is no form to put them on).
    const data = await this.gateway.execute(createOrganization(resource), actor);
    return toOrganization(data.createFhirOrganization);
  }

  async update(actor: Actor, id: string, command: OrganizationCommand): Promise<Organization> {
    const data = await this.gateway.execute(updateOrganization(id, toFhirPatch(command)), actor, { fieldMap: FIELD_MAP });
    return toOrganization(data.updateFhirOrganization);
  }

  async delete(actor: Actor, id: string): Promise<void> {
    await this.gateway.execute(deleteOrganization(id), actor);
  }

  async listChildren(actor: Actor, parentId: string | null, offset: number): Promise<HierarchyPage<OrganizationTreeNode>> {
    const data = await this.gateway.execute(
      searchOrganizationChildren({ parent: parentId ? `Organization/${parentId}` : null, count: HIERARCHY_PAGE_SIZE, offset }),
      actor,
    );
    const result = data.searchFhirOrganizations;
    const nodes = await withChildCounts(this.gateway, actor, { searchField: "searchFhirOrganizations", type: "Organization" }, result.organizations.map(toOrganizationTreeNode));
    const total = result.total ?? offset + nodes.length;
    return { nodes, total, nextOffset: nextOffset(offset, nodes.length, total) };
  }

  async ancestorIds(actor: Actor, id: string): Promise<string[]> {
    const data = await this.gateway.execute(searchOrganizationChain(id), actor);
    const result = data.searchFhirOrganizations;
    const self = result.organizations[0];
    if (!self) throw new NotFoundError();
    const parentId = idFromReference(self.partOf?.reference, "Organization");
    return orderAncestors(parentId, (result.includedOrganizations ?? []).map(toOrganizationTreeNode)).map((node) => node.id);
  }

  async descendantIds(actor: Actor, id: string): Promise<{ ids: string[]; truncated: boolean }> {
    const ids: string[] = [];
    let offset = 0;
    for (;;) {
      const data = await this.gateway.execute(searchOrganizationDescendants({ id, count: DESCENDANT_PAGE, offset }), actor);
      const result = data.searchFhirOrganizations;
      ids.push(...result.organizations.map((organization) => organization.id));
      offset += result.organizations.length;
      const total = result.total ?? offset;
      if (result.organizations.length === 0 || offset >= total) return { ids, truncated: false };
      if (ids.length >= MAX_DESCENDANTS) return { ids, truncated: true };
    }
  }

  async dependencies(actor: Actor, id: string, mode: DependencyMode): Promise<DependencyReport> {
    const ref = `Organization/${id}`;
    // Turning an organization off only matters for what is still active; deleting it, for everything that points at it.
    const active = mode === "deactivate";
    const named = (path: string) => (node: { id: string; name?: string | null }) => ({ id: node.id, name: node.name ?? node.id, href: `${path}/${node.id}` });
    const probes: DependencyProbe[] = [
      { kind: "child", searchField: "searchFhirOrganizations", listField: "organizations", selection: "id name", params: [{ name: "partof", value: ref }, ...(active ? [{ name: "active", value: "true" }] : [])], toItem: named("/administration/organizations") },
      { kind: "service", searchField: "searchFhirHealthcareServices", listField: "healthcareServices", selection: "id name", params: [{ name: "organization", value: ref }, ...(active ? [{ name: "active", value: "true" }] : [])], toItem: named("/administration/healthcare-services") },
      { kind: "location", searchField: "searchFhirLocations", listField: "locations", selection: "id name", params: [{ name: "organization", value: ref }, ...(active ? [{ name: "status", value: "active" }] : [])], toItem: named("/administration/locations") },
      {
        kind: "role",
        searchField: "searchFhirPractitionerRoles",
        listField: "practitionerRoles",
        selection: "id practitioner { display }",
        params: [{ name: "organization", value: ref }, ...(active ? [{ name: "active", value: "true" }] : [])],
        toItem: (node) => ({ id: node.id, name: node.practitioner?.display ?? node.id, href: `/administration/practitioner-roles/${node.id}` }),
      },
    ];
    return { groups: await findDependencies(this.gateway, actor, probes) };
  }
}
