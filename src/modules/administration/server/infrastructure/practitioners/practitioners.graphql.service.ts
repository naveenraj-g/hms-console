import type { Actor } from "@/modules/shared/entities/auth/actor";
import { NotFoundError } from "@/modules/shared/server/errors";
import type { ListQuery, Page } from "@/modules/shared/server/fhir/resource-service";
import { toFhirJson } from "@/modules/shared/server/fhir/fhir-json";
import type { ResourceView } from "@/modules/shared/server/fhir/resource-service";
import type { GraphQLClient } from "@/modules/shared/server/graphql";
import type { Practitioner, TPractitionerForm } from "../../../entities/practitioner";
import type { PractitionersService, PractitionerSortField } from "../../domain/practitioners.service";
import { createPractitioner, deletePractitioner, getPractitioner, searchPractitioners, updatePractitioner } from "./practitioner.documents";
import { FIELD_MAP, searchParams, sortParam, toPractitioner, toFhirInput, toFhirPatch } from "./practitioner.mapper";

/** Practitioners from the FHIR gateway over GraphQL: knows the documents and the FHIR mapping, nothing about pages or forms. */
export class PractitionersGraphqlService implements PractitionersService {
  constructor(private readonly gateway: GraphQLClient) {}

  async list(actor: Actor, query: ListQuery<PractitionerSortField>): Promise<Page<Practitioner>> {
    const params = searchParams(query);
    const data = await this.gateway.execute(
      searchPractitioners({
        params: params.length > 0 ? params : undefined,
        count: query.pageSize,
        offset: (query.page - 1) * query.pageSize,
        sort: sortParam(query.sort),
      }),
      actor,
    );
    const result = data.searchFhirPractitioners;
    return { items: result.practitioners.map(toPractitioner), total: result.total ?? result.practitioners.length };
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

  async update(actor: Actor, id: string, command: TPractitionerForm): Promise<Practitioner> {
    const data = await this.gateway.execute(updatePractitioner(id, toFhirPatch(command)), actor, { fieldMap: FIELD_MAP });
    return toPractitioner(data.updateFhirPractitioner);
  }

  async delete(actor: Actor, id: string): Promise<void> {
    await this.gateway.execute(deletePractitioner(id), actor);
  }
}
