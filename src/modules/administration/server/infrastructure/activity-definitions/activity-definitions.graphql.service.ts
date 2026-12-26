import type { Actor } from "@/modules/shared/entities/auth/actor";
import type { DependencyReport } from "@/modules/shared/entities/hierarchy";
import { NotFoundError } from "@/modules/shared/server/errors";
import { findDependencies, type DependencyProbe } from "@/modules/shared/server/fhir/dependencies";
import { IDENTIFIER_KEYS, elements } from "@/modules/shared/server/fhir/field-map";
import { toFhirJson } from "@/modules/shared/server/fhir/fhir-json";
import type { ResourceView } from "@/modules/shared/server/fhir/resource-service";
import type { GraphQLClient } from "@/modules/shared/server/graphql";
import type { ActivityDefinition } from "../../../entities/activity-definition";
import type {
  ActivityDefinitionCommand,
  ActivityDefinitionsService,
  ListActivityDefinitionsQuery,
} from "../../domain/activity-definitions.service";
import type { Page } from "../../domain/organizations.service";
import {
  createActivityDefinition,
  deleteActivityDefinition,
  getActivityDefinition,
  searchActivityDefinitions,
  updateActivityDefinition,
} from "./activity-definition.documents";
import { toActivityDefinition, toFhirInput, toFhirPatch, toFhirSort } from "./activity-definition.mapper";

const concept = (fhir: string, form: string): Record<string, string> => ({
  [`${fhir}`]: `${form}.text`,
  [`${fhir}.text`]: `${form}.text`,
  [`${fhir}.coding.*`]: `${form}.text`,
  [`${fhir}.coding.*.code`]: `${form}.text`,
});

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
  experimental: "experimental",
  ...concept("code", "code"),
  kind: "kind",
  intent: "intent",
  priority: "priority",
  doNotPerform: "doNotPerform",
  description: "description",
  usage: "usage",
  purpose: "purpose",
  "specimenRequirement.*": "specimenRequirement.*.reference",
  "specimenRequirement.*.reference": "specimenRequirement.*.reference",
  "observationResultRequirement.*": "observationResultRequirement.*.reference",
  "observationResultRequirement.*.reference": "observationResultRequirement.*.reference",
  location: "location.reference",
  "location.reference": "location.reference",
  ...conceptList("bodySite", "bodySite"),
  ...conceptList("topic", "topic"),
  url: "url",
  version: "version",
  publisher: "publisher",
  copyright: "copyright",
  ...elements("identifier.*", "identifiers.*", IDENTIFIER_KEYS),
  "identifier.*.type": "identifiers.*.type",
};

const matchesSearch = (item: ActivityDefinition, q: string): boolean => {
  const needle = q.toLowerCase();
  const candidates: (string | undefined)[] = [
    item.title,
    item.name,
    item.code.text,
    ...item.code.coding.flatMap((c) => [c.display, c.code]),
  ];
  return candidates.some((value) => value?.toLowerCase().includes(needle));
};

const FETCH_BATCH = 200;
const SEARCH_BATCHES = 10;

/** Services from the FHIR gateway over GraphQL for ActivityDefinition. */
export class ActivityDefinitionsGraphqlService implements ActivityDefinitionsService {
  constructor(private readonly gateway: GraphQLClient) {}

  async list(actor: Actor, query: ListActivityDefinitionsQuery): Promise<Page<ActivityDefinition>> {
    const params: { name: string; value: string }[] = [];
    if (query.statuses.length === 1) params.push({ name: "status", value: query.statuses[0] });
    const sort = toFhirSort(query.sort);
    const useClientFilter = Boolean(query.search) || query.statuses.length > 1;

    if (!useClientFilter) {
      const data = await this.gateway.execute(
        searchActivityDefinitions({
          params: params.length > 0 ? params : undefined,
          count: query.pageSize,
          offset: (query.page - 1) * query.pageSize,
          sort,
        }),
        actor,
      );
      const result = data.searchFhirActivityDefinitions;
      const items = result.activityDefinitions.map(toActivityDefinition);
      return { items, total: result.total ?? items.length };
    }

    const items: ActivityDefinition[] = [];
    for (let offset = 0, batchNumber = 0; batchNumber < SEARCH_BATCHES; batchNumber++, offset += FETCH_BATCH) {
      const data = await this.gateway.execute(
        searchActivityDefinitions({
          params: params.length > 0 ? params : undefined,
          count: FETCH_BATCH,
          offset,
          sort,
        }),
        actor,
      );
      const result = data.searchFhirActivityDefinitions;
      const batch = result.activityDefinitions.map(toActivityDefinition);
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

  async get(actor: Actor, id: string): Promise<ActivityDefinition> {
    const data = await this.gateway.execute(getActivityDefinition(id), actor);
    if (!data.getFhirActivityDefinition) throw new NotFoundError();
    return toActivityDefinition(data.getFhirActivityDefinition);
  }

  async view(actor: Actor, id: string): Promise<ResourceView<ActivityDefinition>> {
    const data = await this.gateway.execute(getActivityDefinition(id), actor);
    const node = data.getFhirActivityDefinition;
    if (!node) throw new NotFoundError();
    return { entity: toActivityDefinition(node), fhir: toFhirJson("ActivityDefinition", node) };
  }

  async create(actor: Actor, command: ActivityDefinitionCommand): Promise<ActivityDefinition> {
    const data = await this.gateway.execute(createActivityDefinition(toFhirInput(command)), actor, {
      fieldMap: FIELD_MAP,
    });
    return toActivityDefinition(data.createFhirActivityDefinition);
  }

  async createFromFhir(actor: Actor, resource: Record<string, unknown>): Promise<ActivityDefinition> {
    const data = await this.gateway.execute(createActivityDefinition(resource), actor);
    return toActivityDefinition(data.createFhirActivityDefinition);
  }

  async update(actor: Actor, id: string, command: ActivityDefinitionCommand): Promise<ActivityDefinition> {
    const data = await this.gateway.execute(updateActivityDefinition(id, toFhirPatch(command)), actor, {
      fieldMap: FIELD_MAP,
    });
    return toActivityDefinition(data.updateFhirActivityDefinition);
  }

  async delete(actor: Actor, id: string): Promise<void> {
    await this.gateway.execute(deleteActivityDefinition(id), actor);
  }

  /**
   * What still depends on this test: the price definitions (ChargeItemDefinition) that point at it, which the billing
   * desk reads to price an order. Deleting the test would leave those orders with no price. Only a delete is checked
   * (a retired test keeps its prices); a user who may not read price definitions gets a check without them.
   */
  async dependencies(actor: Actor, id: string): Promise<DependencyReport> {
    const probes: DependencyProbe[] = [
      {
        kind: "price",
        searchField: "searchFhirChargeItemDefinitions",
        listField: "chargeItemDefinitions",
        selection: "id url",
        params: [{ name: "instance", value: `ActivityDefinition/${id}` }],
        toItem: (node) => ({ id: node.id, name: node.url ?? node.id }),
      },
    ];
    return { groups: await findDependencies(this.gateway, actor, probes) };
  }
}
