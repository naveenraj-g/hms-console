import type { Actor } from "@/modules/shared/entities/auth/actor";
import { NotFoundError } from "@/modules/shared/server/errors";
import type { ListQuery, Page } from "@/modules/shared/server/fhir/resource-service";
import type { GraphQLClient } from "@/modules/shared/server/graphql";
import type { Coverage, TCoverageForm } from "../../../entities/coverage";
import type { CoveragesService, CoverageSortField } from "../../domain/coverages.service";
import { createCoverage, deleteCoverage, getCoverage, searchCoverages, updateCoverage } from "./coverage.documents";
import { FIELD_MAP, searchParams, sortParam, toCoverage, toFhirInput, toFhirPatch } from "./coverage.mapper";

/** Coverages from the FHIR gateway over GraphQL: knows the documents and the FHIR mapping, nothing about pages or forms. */
export class CoveragesGraphqlService implements CoveragesService {
  constructor(private readonly gateway: GraphQLClient) {}

  async list(actor: Actor, query: ListQuery<CoverageSortField>): Promise<Page<Coverage>> {
    const params = searchParams(query);
    const data = await this.gateway.execute(
      searchCoverages({
        params: params.length > 0 ? params : undefined,
        count: query.pageSize,
        offset: (query.page - 1) * query.pageSize,
        sort: sortParam(query.sort),
      }),
      actor,
    );
    const result = data.searchFhirCoverages;
    return { items: result.coverages.map(toCoverage), total: result.total ?? result.coverages.length };
  }

  async get(actor: Actor, id: string): Promise<Coverage> {
    const data = await this.gateway.execute(getCoverage(id), actor);
    if (!data.getFhirCoverage) throw new NotFoundError();
    return toCoverage(data.getFhirCoverage);
  }

  async create(actor: Actor, command: TCoverageForm): Promise<Coverage> {
    const data = await this.gateway.execute(createCoverage(toFhirInput(command)), actor, { fieldMap: FIELD_MAP });
    return toCoverage(data.createFhirCoverage);
  }

  async createFromFhir(actor: Actor, resource: Record<string, unknown>): Promise<Coverage> {
    // No field map: the FHIR server's errors keep their element paths (there is no form to put them on).
    const data = await this.gateway.execute(createCoverage(resource), actor);
    return toCoverage(data.createFhirCoverage);
  }

  async update(actor: Actor, id: string, command: TCoverageForm): Promise<Coverage> {
    const data = await this.gateway.execute(updateCoverage(id, toFhirPatch(command)), actor, { fieldMap: FIELD_MAP });
    return toCoverage(data.updateFhirCoverage);
  }

  async delete(actor: Actor, id: string): Promise<void> {
    await this.gateway.execute(deleteCoverage(id), actor);
  }
}
