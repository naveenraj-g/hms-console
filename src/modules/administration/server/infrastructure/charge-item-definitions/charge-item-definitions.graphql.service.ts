import type { Actor } from "@/modules/shared/entities/auth/actor";
import type { DependencyReport } from "@/modules/shared/entities/hierarchy";
import { NotFoundError } from "@/modules/shared/server/errors";
import { IDENTIFIER_KEYS, PERIOD_KEYS, elements } from "@/modules/shared/server/fhir/field-map";
import { toFhirJson } from "@/modules/shared/server/fhir/fhir-json";
import type { ResourceView } from "@/modules/shared/server/fhir/resource-service";
import type { GraphQLClient } from "@/modules/shared/server/graphql";
import type { ChargeItemDefinition } from "../../../entities/charge-item-definition";
import type {
  ChargeItemDefinitionCommand,
  ChargeItemDefinitionsService,
  ListChargeItemDefinitionsQuery,
} from "../../domain/charge-item-definitions.service";
import type { Page } from "../../domain/organizations.service";
import {
  createChargeItemDefinition,
  deleteChargeItemDefinition,
  getChargeItemDefinition,
  searchChargeItemDefinitions,
  updateChargeItemDefinition,
} from "./charge-item-definition.documents";
import { toChargeItemDefinition, toFhirInput, toFhirPatch, toFhirSort } from "./charge-item-definition.mapper";

const concept = (fhir: string, form: string): Record<string, string> => ({
  [`${fhir}`]: `${form}.text`,
  [`${fhir}.text`]: `${form}.text`,
  [`${fhir}.coding.*`]: `${form}.text`,
  [`${fhir}.coding.*.code`]: `${form}.text`,
});

const FIELD_MAP: Record<string, string> = {
  title: "title",
  name: "name",
  status: "status",
  url: "url",
  version: "version",
  publisher: "publisher",
  experimental: "experimental",
  ...concept("code", "code"),
  description: "description",
  purpose: "purpose",
  copyright: "copyright",
  "instance.*": "instance.*.reference",
  "instance.*.reference": "instance.*.reference",
  "applicability.*.condition.description": "applicability.*.description",
  "applicability.*.condition.expression": "applicability.*.expression",
  "applicability.*.condition.language": "applicability.*.language",
  ...elements("applicability.*", "applicability.*", PERIOD_KEYS.map((k) => k.replace("period.", "effectivePeriod."))),
  "propertyGroup.*.priceComponent.*.type": "propertyGroup.*.priceComponent.*.type",
  "propertyGroup.*.priceComponent.*.factor": "propertyGroup.*.priceComponent.*.factor",
  "propertyGroup.*.priceComponent.*.amount.value": "propertyGroup.*.priceComponent.*.amountValue",
  "propertyGroup.*.priceComponent.*.amount.currency": "propertyGroup.*.priceComponent.*.amountCurrency",
  ...elements("identifier.*", "identifiers.*", IDENTIFIER_KEYS),
  "identifier.*.type": "identifiers.*.type",
};

const matchesSearch = (item: ChargeItemDefinition, q: string): boolean => {
  const needle = q.toLowerCase();
  const candidates: (string | undefined)[] = [
    item.title,
    item.name,
    item.url,
    item.code.text,
    ...item.code.coding.flatMap((c) => [c.display, c.code]),
  ];
  return candidates.some((value) => value?.toLowerCase().includes(needle));
};

const FETCH_BATCH = 200;
const SEARCH_BATCHES = 10;

/** Services from the FHIR gateway over GraphQL for ChargeItemDefinition (FHIR R5). */
export class ChargeItemDefinitionsGraphqlService implements ChargeItemDefinitionsService {
  constructor(private readonly gateway: GraphQLClient) {}

  async list(actor: Actor, query: ListChargeItemDefinitionsQuery): Promise<Page<ChargeItemDefinition>> {
    const params: { name: string; value: string }[] = [];
    if (query.statuses.length === 1) params.push({ name: "status", value: query.statuses[0] });
    const sort = toFhirSort(query.sort);
    const useClientFilter = Boolean(query.search) || query.statuses.length > 1;

    if (!useClientFilter) {
      const data = await this.gateway.execute(
        searchChargeItemDefinitions({
          params: params.length > 0 ? params : undefined,
          count: query.pageSize,
          offset: (query.page - 1) * query.pageSize,
          sort,
        }),
        actor,
      );
      const result = data.searchFhirChargeItemDefinitions;
      const items = result.chargeItemDefinitions.map(toChargeItemDefinition);
      return { items, total: result.total ?? items.length };
    }

    const items: ChargeItemDefinition[] = [];
    for (let offset = 0, batchNumber = 0; batchNumber < SEARCH_BATCHES; batchNumber++, offset += FETCH_BATCH) {
      const data = await this.gateway.execute(
        searchChargeItemDefinitions({
          params: params.length > 0 ? params : undefined,
          count: FETCH_BATCH,
          offset,
          sort,
        }),
        actor,
      );
      const result = data.searchFhirChargeItemDefinitions;
      const batch = result.chargeItemDefinitions.map(toChargeItemDefinition);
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

  async get(actor: Actor, id: string): Promise<ChargeItemDefinition> {
    const data = await this.gateway.execute(getChargeItemDefinition(id), actor);
    if (!data.getFhirChargeItemDefinition) throw new NotFoundError();
    return toChargeItemDefinition(data.getFhirChargeItemDefinition);
  }

  async view(actor: Actor, id: string): Promise<ResourceView<ChargeItemDefinition>> {
    const data = await this.gateway.execute(getChargeItemDefinition(id), actor);
    const node = data.getFhirChargeItemDefinition;
    if (!node) throw new NotFoundError();
    return { entity: toChargeItemDefinition(node), fhir: toFhirJson("ChargeItemDefinition", node) };
  }

  async create(actor: Actor, command: ChargeItemDefinitionCommand): Promise<ChargeItemDefinition> {
    const data = await this.gateway.execute(createChargeItemDefinition(toFhirInput(command)), actor, {
      fieldMap: FIELD_MAP,
    });
    return toChargeItemDefinition(data.createFhirChargeItemDefinition);
  }

  async createFromFhir(actor: Actor, resource: Record<string, unknown>): Promise<ChargeItemDefinition> {
    const data = await this.gateway.execute(createChargeItemDefinition(resource), actor);
    return toChargeItemDefinition(data.createFhirChargeItemDefinition);
  }

  async update(actor: Actor, id: string, command: ChargeItemDefinitionCommand): Promise<ChargeItemDefinition> {
    const data = await this.gateway.execute(updateChargeItemDefinition(id, toFhirPatch(command)), actor, {
      fieldMap: FIELD_MAP,
    });
    return toChargeItemDefinition(data.updateFhirChargeItemDefinition);
  }

  async delete(actor: Actor, id: string): Promise<void> {
    await this.gateway.execute(deleteChargeItemDefinition(id), actor);
  }

  /**
   * A price that is still ACTIVE is what billing prices orders with, so deleting it would leave them with "No price set".
   * It is reported as "still active" (one item, itself) and must be set to Retired first; a retired or draft price may go.
   */
  async dependencies(actor: Actor, id: string): Promise<DependencyReport> {
    const data = await this.gateway.execute(getChargeItemDefinition(id), actor);
    const node = data.getFhirChargeItemDefinition;
    if (!node) throw new NotFoundError();
    if (node.status !== "active") return { groups: [] };
    const item = toChargeItemDefinition(node);
    return { groups: [{ kind: "active", total: 1, items: [{ id, name: item.title || item.name || id, href: `/administration/charge-item-definitions/${id}` }] }] };
  }
}
