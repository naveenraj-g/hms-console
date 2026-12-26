import type { Actor } from "@/modules/shared/entities/auth/actor";
import { NotFoundError } from "@/modules/shared/server/errors";
import { IDENTIFIER_KEYS, elements } from "@/modules/shared/server/fhir/field-map";
import { toFhirJson } from "@/modules/shared/server/fhir/fhir-json";
import type { ResourceView } from "@/modules/shared/server/fhir/resource-service";
import type { GraphQLClient } from "@/modules/shared/server/graphql";
import type { PlanDefinition } from "../../../entities/plan-definition";
import type {
  ListPlanDefinitionsQuery,
  PlanDefinitionCommand,
  PlanDefinitionsService,
} from "../../domain/plan-definitions.service";
import type { Page } from "../../domain/organizations.service";
import {
  createPlanDefinition,
  deletePlanDefinition,
  getPlanDefinition,
  searchPlanDefinitions,
  updatePlanDefinition,
} from "./plan-definition.documents";
import { toFhirInput, toFhirPatch, toFhirSort, toPlanDefinition } from "./plan-definition.mapper";

const conceptList = (fhir: string, form: string): Record<string, string> => ({
  [`${fhir}.*`]: `${form}.*`,
  [`${fhir}.*.text`]: `${form}.*`,
  [`${fhir}.*.coding.*`]: `${form}.*`,
  [`${fhir}.*.coding.*.code`]: `${form}.*`,
});

const FIELD_MAP: Record<string, string> = {
  title: "title",
  name: "name",
  subtitle: "subtitle",
  status: "status",
  type: "type",
  "type.*": "type",
  "type.coding.*": "type",
  "type.coding.*.code": "type",
  url: "url",
  version: "version",
  publisher: "publisher",
  experimental: "experimental",
  description: "description",
  usage: "usage",
  purpose: "purpose",
  copyright: "copyright",
  ...conceptList("topic", "topic"),
  ...conceptList("goal.*.description", "goal.*.description"),
  ...conceptList("goal.*.category", "goal.*.category"),
  ...conceptList("goal.*.priority", "goal.*.priority"),
  "action.*.title": "action.*.title",
  "action.*.description": "action.*.description",
  "action.*.definitionCanonical": "action.*.definition.reference",
  "action.*.priority": "action.*.priority",
  "action.*.requiredBehavior": "action.*.requiredBehavior",
  "action.*.selectionBehavior": "action.*.selectionBehavior",
  "action.*.groupingBehavior": "action.*.groupingBehavior",
  "action.*.precheckBehavior": "action.*.precheckBehavior",
  "action.*.cardinalityBehavior": "action.*.cardinalityBehavior",
  ...conceptList("action.*.code", "action.*.code"),
  ...elements("identifier.*", "identifiers.*", IDENTIFIER_KEYS),
  "identifier.*.type": "identifiers.*.type",
};

const matchesSearch = (item: PlanDefinition, q: string): boolean => {
  const needle = q.toLowerCase();
  const candidates: (string | undefined)[] = [
    item.title,
    item.name,
    item.type,
    item.url,
    ...item.action.map((a) => a.title),
  ];
  return candidates.some((value) => value?.toLowerCase().includes(needle));
};

const FETCH_BATCH = 200;
const SEARCH_BATCHES = 10;

/** Services from the FHIR gateway over GraphQL for PlanDefinition. */
export class PlanDefinitionsGraphqlService implements PlanDefinitionsService {
  constructor(private readonly gateway: GraphQLClient) {}

  async list(actor: Actor, query: ListPlanDefinitionsQuery): Promise<Page<PlanDefinition>> {
    const params: { name: string; value: string }[] = [];
    if (query.statuses.length === 1) params.push({ name: "status", value: query.statuses[0] });
    const sort = toFhirSort(query.sort);
    const useClientFilter = Boolean(query.search) || query.statuses.length > 1;

    if (!useClientFilter) {
      const data = await this.gateway.execute(
        searchPlanDefinitions({
          params: params.length > 0 ? params : undefined,
          count: query.pageSize,
          offset: (query.page - 1) * query.pageSize,
          sort,
        }),
        actor,
      );
      const result = data.searchFhirPlanDefinitions;
      const items = result.planDefinitions.map(toPlanDefinition);
      return { items, total: result.total ?? items.length };
    }

    const items: PlanDefinition[] = [];
    for (let offset = 0, batchNumber = 0; batchNumber < SEARCH_BATCHES; batchNumber++, offset += FETCH_BATCH) {
      const data = await this.gateway.execute(
        searchPlanDefinitions({
          params: params.length > 0 ? params : undefined,
          count: FETCH_BATCH,
          offset,
          sort,
        }),
        actor,
      );
      const result = data.searchFhirPlanDefinitions;
      const batch = result.planDefinitions.map(toPlanDefinition);
      items.push(...batch);
      if (batch.length < FETCH_BATCH || (result.total !== null && result.total !== undefined && items.length >= result.total)) {
        break;
      }
    }

    const filtered = items.filter((item) => {
      if (query.search && !matchesSearch(item, query.search)) return false;
      if (query.statuses.length > 0 && !query.statuses.includes(item.status)) return false;
      return true;
    });
    const start = (query.page - 1) * query.pageSize;
    return { items: filtered.slice(start, start + query.pageSize), total: filtered.length };
  }

  async get(actor: Actor, id: string): Promise<PlanDefinition> {
    const data = await this.gateway.execute(getPlanDefinition(id), actor);
    if (!data.getFhirPlanDefinition) throw new NotFoundError();
    return toPlanDefinition(data.getFhirPlanDefinition);
  }

  async view(actor: Actor, id: string): Promise<ResourceView<PlanDefinition>> {
    const data = await this.gateway.execute(getPlanDefinition(id), actor);
    const node = data.getFhirPlanDefinition;
    if (!node) throw new NotFoundError();
    return { entity: toPlanDefinition(node), fhir: toFhirJson("PlanDefinition", node) };
  }

  async create(actor: Actor, command: PlanDefinitionCommand): Promise<PlanDefinition> {
    const data = await this.gateway.execute(createPlanDefinition(toFhirInput(command)), actor, {
      fieldMap: FIELD_MAP,
    });
    return toPlanDefinition(data.createFhirPlanDefinition);
  }

  async createFromFhir(actor: Actor, resource: Record<string, unknown>): Promise<PlanDefinition> {
    const data = await this.gateway.execute(createPlanDefinition(resource), actor);
    return toPlanDefinition(data.createFhirPlanDefinition);
  }

  async update(actor: Actor, id: string, command: PlanDefinitionCommand): Promise<PlanDefinition> {
    const data = await this.gateway.execute(updatePlanDefinition(id, toFhirPatch(command)), actor, {
      fieldMap: FIELD_MAP,
    });
    return toPlanDefinition(data.updateFhirPlanDefinition);
  }

  async delete(actor: Actor, id: string): Promise<void> {
    await this.gateway.execute(deletePlanDefinition(id), actor);
  }
}
