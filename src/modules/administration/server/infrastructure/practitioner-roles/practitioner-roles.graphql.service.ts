import type { Actor } from "@/modules/shared/entities/auth/actor";
import { NotFoundError } from "@/modules/shared/server/errors";
import type { ListQuery, Page } from "@/modules/shared/server/fhir/resource-service";
import { toFhirJson } from "@/modules/shared/server/fhir/fhir-json";
import type { ResourceView } from "@/modules/shared/server/fhir/resource-service";
import type { GraphQLClient } from "@/modules/shared/server/graphql";
import type { PractitionerRole, TPractitionerRoleForm } from "../../../entities/practitioner-role";
import type { PractitionerRolesService, PractitionerRoleSortField } from "../../domain/practitioner-roles.service";
import { createPractitionerRole, deletePractitionerRole, getPractitionerRole, searchPractitionerRoles, updatePractitionerRole } from "./practitioner-role.documents";
import { FIELD_MAP, searchParams, sortParam, toPractitionerRole, toFhirInput, toFhirPatch } from "./practitioner-role.mapper";

/** PractitionerRoles from the FHIR gateway over GraphQL: knows the documents and the FHIR mapping, nothing about pages or forms. */
export class PractitionerRolesGraphqlService implements PractitionerRolesService {
  constructor(private readonly gateway: GraphQLClient) {}

  async list(actor: Actor, query: ListQuery<PractitionerRoleSortField>): Promise<Page<PractitionerRole>> {
    const params = searchParams(query);
    const data = await this.gateway.execute(
      searchPractitionerRoles({
        params: params.length > 0 ? params : undefined,
        count: query.pageSize,
        offset: (query.page - 1) * query.pageSize,
        sort: sortParam(query.sort),
      }),
      actor,
    );
    const result = data.searchFhirPractitionerRoles;
    return { items: result.practitionerRoles.map(toPractitionerRole), total: result.total ?? result.practitionerRoles.length };
  }

  async get(actor: Actor, id: string): Promise<PractitionerRole> {
    const data = await this.gateway.execute(getPractitionerRole(id), actor);
    if (!data.getFhirPractitionerRole) throw new NotFoundError();
    return toPractitionerRole(data.getFhirPractitionerRole);
  }

  async view(actor: Actor, id: string): Promise<ResourceView<PractitionerRole>> {
    const data = await this.gateway.execute(getPractitionerRole(id), actor);
    const node = data.getFhirPractitionerRole;
    if (!node) throw new NotFoundError();
    return { entity: toPractitionerRole(node), fhir: toFhirJson("PractitionerRole", node) };
  }

  async create(actor: Actor, command: TPractitionerRoleForm): Promise<PractitionerRole> {
    const data = await this.gateway.execute(createPractitionerRole(toFhirInput(command)), actor, { fieldMap: FIELD_MAP });
    return toPractitionerRole(data.createFhirPractitionerRole);
  }

  async createFromFhir(actor: Actor, resource: Record<string, unknown>): Promise<PractitionerRole> {
    // No field map: the FHIR server's errors keep their element paths (there is no form to put them on).
    const data = await this.gateway.execute(createPractitionerRole(resource), actor);
    return toPractitionerRole(data.createFhirPractitionerRole);
  }

  async update(actor: Actor, id: string, command: TPractitionerRoleForm): Promise<PractitionerRole> {
    const data = await this.gateway.execute(updatePractitionerRole(id, toFhirPatch(command)), actor, { fieldMap: FIELD_MAP });
    return toPractitionerRole(data.updateFhirPractitionerRole);
  }

  async delete(actor: Actor, id: string): Promise<void> {
    await this.gateway.execute(deletePractitionerRole(id), actor);
  }
}
