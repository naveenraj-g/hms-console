import type { Actor } from "@/modules/shared/entities/auth/actor";
import { NotFoundError } from "@/modules/shared/server/errors";
import type { ListQuery, Page } from "@/modules/shared/server/fhir/resource-service";
import type { GraphQLClient } from "@/modules/shared/server/graphql";
import type { Endpoint, TEndpointForm } from "../../../entities/endpoint";
import type { EndpointsService, EndpointSortField } from "../../domain/endpoints.service";
import { createEndpoint, deleteEndpoint, getEndpoint, searchEndpoints, updateEndpoint } from "./endpoint.documents";
import { FIELD_MAP, searchParams, sortParam, toEndpoint, toFhirInput, toFhirPatch } from "./endpoint.mapper";

/** Endpoints from the FHIR gateway over GraphQL: knows the documents and the FHIR mapping, nothing about pages or forms. */
export class EndpointsGraphqlService implements EndpointsService {
  constructor(private readonly gateway: GraphQLClient) {}

  async list(actor: Actor, query: ListQuery<EndpointSortField>): Promise<Page<Endpoint>> {
    const params = searchParams(query);
    const data = await this.gateway.execute(
      searchEndpoints({
        params: params.length > 0 ? params : undefined,
        count: query.pageSize,
        offset: (query.page - 1) * query.pageSize,
        sort: sortParam(query.sort),
      }),
      actor,
    );
    const result = data.searchFhirEndpoints;
    return { items: result.endpoints.map(toEndpoint), total: result.total ?? result.endpoints.length };
  }

  async get(actor: Actor, id: string): Promise<Endpoint> {
    const data = await this.gateway.execute(getEndpoint(id), actor);
    if (!data.getFhirEndpoint) throw new NotFoundError();
    return toEndpoint(data.getFhirEndpoint);
  }

  async create(actor: Actor, command: TEndpointForm): Promise<Endpoint> {
    const data = await this.gateway.execute(createEndpoint(toFhirInput(command)), actor, { fieldMap: FIELD_MAP });
    return toEndpoint(data.createFhirEndpoint);
  }

  async createFromFhir(actor: Actor, resource: Record<string, unknown>): Promise<Endpoint> {
    // No field map: the FHIR server's errors keep their element paths (there is no form to put them on).
    const data = await this.gateway.execute(createEndpoint(resource), actor);
    return toEndpoint(data.createFhirEndpoint);
  }

  async update(actor: Actor, id: string, command: TEndpointForm): Promise<Endpoint> {
    const data = await this.gateway.execute(updateEndpoint(id, toFhirPatch(command)), actor, { fieldMap: FIELD_MAP });
    return toEndpoint(data.updateFhirEndpoint);
  }

  async delete(actor: Actor, id: string): Promise<void> {
    await this.gateway.execute(deleteEndpoint(id), actor);
  }
}
