import type { Actor } from "@/modules/shared/entities/auth/actor";
import type { DependencyReport } from "@/modules/shared/entities/hierarchy";
import { AppError, NotFoundError } from "@/modules/shared/server/errors";
import { IDENTIFIER_KEYS, elements } from "@/modules/shared/server/fhir/field-map";
import { toFhirJson } from "@/modules/shared/server/fhir/fhir-json";
import type { ResourceView } from "@/modules/shared/server/fhir/resource-service";
import type { GraphQLClient } from "@/modules/shared/server/graphql";
import type { SpecimenDefinition } from "../../../entities/specimen-definition";
import type {
  ListSpecimenDefinitionsQuery,
  SpecimenDefinitionCommand,
  SpecimenDefinitionsService,
} from "../../domain/specimen-definitions.service";
import type { Page } from "../../domain/organizations.service";
import { testsAskingForSpecimen } from "./specimen-definition.dependents";
import {
  createSpecimenDefinition,
  deleteSpecimenDefinition,
  getSpecimenDefinition,
  searchActivityDefinitionSpecimens,
  searchSpecimenDefinitions,
  updateSpecimenDefinition,
} from "./specimen-definition.documents";
import { toFhirInput, toFhirPatch, toFhirSort, toSpecimenDefinition } from "./specimen-definition.mapper";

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
  ...elements("identifier", "identifier", IDENTIFIER_KEYS),
  "identifier.type": "identifier.type",
  ...concept("typeCollected", "typeCollected"),
  ...conceptList("patientPreparation", "patientPreparation"),
  timeAspect: "timeAspect",
  ...conceptList("collection", "collection"),
  "typeTested.*.preference": "typeTested.*.preference",
  "typeTested.*.requirement": "typeTested.*.requirement",
  "typeTested.*.container.description": "typeTested.*.container.description",
  "typeTested.*.container.minimumVolumeString": "typeTested.*.container.minimumVolumeString",
  "typeTested.*.container.preparation": "typeTested.*.container.preparation",
};

const matchesSearch = (item: SpecimenDefinition, q: string): boolean => {
  const needle = q.toLowerCase();
  const candidates: (string | undefined)[] = [
    item.typeCollected.text,
    ...item.typeCollected.coding.flatMap((c) => [c.display, c.code]),
    item.timeAspect,
    item.identifier.value,
    ...item.collection.flatMap((cat) => [cat.text, ...cat.coding.flatMap((c) => [c.display, c.code])]),
    ...item.typeTested.flatMap((t) => [
      t.container.type.text,
      ...t.container.type.coding.flatMap((c) => [c.display, c.code]),
    ]),
  ];
  return candidates.some((value) => value?.toLowerCase().includes(needle));
};

const FETCH_BATCH = 200;
/** The most pages a search reads, so a very large list can never keep a request busy (2000 definitions). */
const SEARCH_BATCHES = 10;
const MAX_BATCHES = 50;

/** Services from the FHIR gateway over GraphQL for SpecimenDefinition. */
export class SpecimenDefinitionsGraphqlService implements SpecimenDefinitionsService {
  constructor(private readonly gateway: GraphQLClient) {}

  async list(actor: Actor, query: ListSpecimenDefinitionsQuery): Promise<Page<SpecimenDefinition>> {
    const sort = toFhirSort(query.sort);
    if (!query.search) {
      const data = await this.gateway.execute(
        searchSpecimenDefinitions({
          count: query.pageSize,
          offset: (query.page - 1) * query.pageSize,
          sort,
        }),
        actor,
      );
      const result = data.searchFhirSpecimenDefinitions;
      const items = result.specimenDefinitions.map(toSpecimenDefinition);
      return { items, total: result.total ?? items.length };
    }

    const items: SpecimenDefinition[] = [];
    let offset = 0;
    for (let batchNumber = 0; batchNumber < SEARCH_BATCHES; batchNumber++) {
      const data = await this.gateway.execute(
        searchSpecimenDefinitions({ count: FETCH_BATCH, offset, sort }),
        actor,
      );
      const result = data.searchFhirSpecimenDefinitions;
      const batch = result.specimenDefinitions.map(toSpecimenDefinition);
      items.push(...batch);
      const total = result.total;
      if (batch.length < FETCH_BATCH || (total !== null && total !== undefined && items.length >= total)) break;
      offset += FETCH_BATCH;
    }

    const filtered = items.filter((item) => matchesSearch(item, query.search));
    const start = (query.page - 1) * query.pageSize;
    return { items: filtered.slice(start, start + query.pageSize), total: filtered.length };
  }

  async get(actor: Actor, id: string): Promise<SpecimenDefinition> {
    const data = await this.gateway.execute(getSpecimenDefinition(id), actor);
    if (!data.getFhirSpecimenDefinition) throw new NotFoundError();
    return toSpecimenDefinition(data.getFhirSpecimenDefinition);
  }

  async view(actor: Actor, id: string): Promise<ResourceView<SpecimenDefinition>> {
    const data = await this.gateway.execute(getSpecimenDefinition(id), actor);
    const node = data.getFhirSpecimenDefinition;
    if (!node) throw new NotFoundError();
    return { entity: toSpecimenDefinition(node), fhir: toFhirJson("SpecimenDefinition", node) };
  }

  async create(actor: Actor, command: SpecimenDefinitionCommand): Promise<SpecimenDefinition> {
    const data = await this.gateway.execute(createSpecimenDefinition(toFhirInput(command)), actor, {
      fieldMap: FIELD_MAP,
    });
    return toSpecimenDefinition(data.createFhirSpecimenDefinition);
  }

  async createFromFhir(actor: Actor, resource: Record<string, unknown>): Promise<SpecimenDefinition> {
    const data = await this.gateway.execute(createSpecimenDefinition(resource), actor);
    return toSpecimenDefinition(data.createFhirSpecimenDefinition);
  }

  async update(actor: Actor, id: string, command: SpecimenDefinitionCommand): Promise<SpecimenDefinition> {
    const data = await this.gateway.execute(updateSpecimenDefinition(id, toFhirPatch(command)), actor, {
      fieldMap: FIELD_MAP,
    });
    return toSpecimenDefinition(data.updateFhirSpecimenDefinition);
  }

  async delete(actor: Actor, id: string): Promise<void> {
    await this.gateway.execute(deleteSpecimenDefinition(id), actor);
  }

  async dependencies(actor: Actor, id: string): Promise<DependencyReport> {
    const items: { id: string; name: string }[] = [];
    try {
      for (let offset = 0, batchNumber = 0; batchNumber < MAX_BATCHES; batchNumber++, offset += FETCH_BATCH) {
        const data = await this.gateway.execute(searchActivityDefinitionSpecimens({ count: FETCH_BATCH, offset }), actor);
        const result = data.searchFhirActivityDefinitions;
        items.push(...testsAskingForSpecimen(result.activityDefinitions, id));
        if (result.activityDefinitions.length < FETCH_BATCH || offset + FETCH_BATCH >= (result.total ?? 0)) break;
      }
    } catch (error) {
      if (error instanceof AppError && error.code === "FORBIDDEN") return { groups: [] };
      throw error;
    }
    return { groups: items.length > 0 ? [{ kind: "activityDefinition", total: items.length, items: items.slice(0, 5) }] : [] };
  }
}

