import type { Actor } from "@/modules/shared/entities/auth/actor";
import { NotFoundError } from "@/modules/shared/server/errors";
import type { ListQuery, Page } from "@/modules/shared/server/fhir/resource-service";
import { toFhirJson } from "@/modules/shared/server/fhir/fhir-json";
import type { ResourceView } from "@/modules/shared/server/fhir/resource-service";
import type { GraphQLClient } from "@/modules/shared/server/graphql";
import type { UserLink } from "@/modules/shared/entities/fhir";
import type { Practitioner, TPractitionerForm } from "../../../entities/practitioner";
import type { PractitionersService, PractitionerSortField } from "../../domain/practitioners.service";
import { linkFrom } from "@/modules/shared/server/fhir/user-link";
import { createPractitioner, deletePractitioner, getPractitioner, practitionerUserLink, searchMyPractitioners, searchPractitioners, updatePractitioner, practitionerNames, practitionerUserLinks } from "./practitioner.documents";
import { humanName } from "@/modules/shared/server/fhir/fhir-json";
import { FIELD_MAP, searchParams, sortParam, toPractitioner, toFhirInput, toFhirPatch } from "./practitioner.mapper";

/** Practitioners from the FHIR gateway over GraphQL: knows the documents and the FHIR mapping, nothing about pages or forms. */
export class PractitionersGraphqlService implements PractitionersService {
  constructor(private readonly gateway: GraphQLClient) {}

  async list(actor: Actor, query: ListQuery<PractitionerSortField>): Promise<Page<Practitioner>> {
    const params = searchParams(query);
    const data = await this.gateway.execute(searchPractitioners(this.searchVariables(query, params)), actor);
    const result = data.searchFhirPractitioners;
    return { items: result.practitioners.map(toPractitioner), total: result.total ?? result.practitioners.length };
  }

  async listMine(actor: Actor, query: ListQuery<PractitionerSortField>): Promise<Page<Practitioner>> {
    const params = searchParams(query);
    const data = await this.gateway.execute(searchMyPractitioners(this.searchVariables(query, params)), actor);
    const result = data.searchMyFhirPractitioners;
    return { items: result.practitioners.map(toPractitioner), total: result.total ?? result.practitioners.length };
  }

  private searchVariables(query: ListQuery<PractitionerSortField>, params: ReturnType<typeof searchParams>) {
    return {
      params: params.length > 0 ? params : undefined,
      count: query.pageSize,
      offset: (query.page - 1) * query.pageSize,
      sort: sortParam(query.sort),
    };
  }

  async get(actor: Actor, id: string): Promise<Practitioner> {
    const data = await this.gateway.execute(getPractitioner(id), actor);
    if (!data.getFhirPractitioner) throw new NotFoundError();
    return toPractitioner(data.getFhirPractitioner);
  }

  async view(actor: Actor, id: string): Promise<ResourceView<Practitioner>> {
    const data = await this.gateway.execute(getPractitioner(id), actor);
    const node = data.getFhirPractitioner;
    if (!node) throw new NotFoundError();
    return { entity: toPractitioner(node), fhir: toFhirJson("Practitioner", node) };
  }

  async create(actor: Actor, command: TPractitionerForm): Promise<Practitioner> {
    const data = await this.gateway.execute(createPractitioner(toFhirInput(command)), actor, { fieldMap: FIELD_MAP });
    return toPractitioner(data.createFhirPractitioner);
  }

  async listUserLinks(actor: Actor, include: string) {
    const found = (await this.gateway.execute(practitionerNames(), actor)).searchFhirPractitioners.practitioners;
    const names = new Map(found.map((item) => [item.id, humanName(item.name) || item.id]));
    // The one asked about is read even if it is past the first 100.
    const ids = [...new Set([include, ...names.keys()])];
    const links = await this.gateway.execute(practitionerUserLinks(ids), actor);
    return Object.values(links).map((link) => ({ practitionerId: link.resourceId, name: names.get(link.resourceId) ?? link.resourceId, userId: link.userId ?? null }));
  }

  async getUserLink(actor: Actor, id: string): Promise<UserLink> {
    const data = await this.gateway.execute(practitionerUserLink.get(id), actor);
    return linkFrom(data, practitionerUserLink.getField);
  }

  async linkUser(actor: Actor, id: string, userId: string): Promise<UserLink> {
    const data = await this.gateway.execute(practitionerUserLink.link(id, userId), actor);
    return linkFrom(data, practitionerUserLink.linkField);
  }

  async unlinkUser(actor: Actor, id: string): Promise<void> {
    await this.gateway.execute(practitionerUserLink.unlink(id), actor);
  }

  async createFromFhir(actor: Actor, resource: Record<string, unknown>): Promise<Practitioner> {
    // No field map: the FHIR server's errors keep their element paths (there is no form to put them on).
    const data = await this.gateway.execute(createPractitioner(resource), actor);
    return toPractitioner(data.createFhirPractitioner);
  }

  async update(actor: Actor, id: string, command: TPractitionerForm): Promise<Practitioner> {
    const data = await this.gateway.execute(updatePractitioner(id, toFhirPatch(command)), actor, { fieldMap: FIELD_MAP });
    return toPractitioner(data.updateFhirPractitioner);
  }

  async delete(actor: Actor, id: string): Promise<void> {
    await this.gateway.execute(deletePractitioner(id), actor);
  }
}
