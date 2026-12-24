import type { Actor } from "@/modules/shared/entities/auth/actor";
import type { DependencyReport } from "@/modules/shared/entities/hierarchy";
import { AppError, NotFoundError } from "@/modules/shared/server/errors";
import { IDENTIFIER_KEYS, elements } from "@/modules/shared/server/fhir/field-map";
import { toFhirJson } from "@/modules/shared/server/fhir/fhir-json";
import type { ResourceView } from "@/modules/shared/server/fhir/resource-service";
import type { GraphQLClient } from "@/modules/shared/server/graphql";
import type { ObservationDefinition } from "../../../entities/observation-definition";
import type {
  ListObservationDefinitionsQuery,
  ObservationDefinitionCommand,
  ObservationDefinitionsService,
} from "../../domain/observation-definitions.service";
import type { Page } from "../../domain/organizations.service";
import {
  createObservationDefinition,
  deleteObservationDefinition,
  getObservationDefinition,
  searchActivityDefinitionRequirements,
  searchObservationDefinitions,
  updateObservationDefinition,
} from "./observation-definition.documents";
import { testsAskingFor } from "./observation-definition.dependents";
import { toFhirInput, toFhirPatch, toFhirSort, toObservationDefinition } from "./observation-definition.mapper";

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

/**
 * Where FHIR errors that name an element land on the form. Anything not listed is shown above the form.
 */
const FIELD_MAP: Record<string, string> = {
  ...concept("code", "code"),
  ...conceptList("category", "categories"),
  ...elements("identifier.*", "identifiers.*", IDENTIFIER_KEYS),
  "identifier.*.type": "identifiers.*.type",
  preferredReportName: "preferredReportName",
  permittedDataType: "permittedDataType",
  "permittedDataType.*": "permittedDataType",
  multipleResultsAllowed: "multipleResultsAllowed",
  ...concept("method", "method"),
  "quantitativeDetails.conversionFactor": "quantitativeDetails.conversionFactor",
  "quantitativeDetails.decimalPrecision": "quantitativeDetails.decimalPrecision",
  "qualifiedInterval.*.category": "qualifiedInterval.*.category",
  "qualifiedInterval.*.gender": "qualifiedInterval.*.gender",
  "qualifiedInterval.*.condition": "qualifiedInterval.*.condition",
  "qualifiedInterval.*.range.low.value": "qualifiedInterval.*.range.low.value",
  "qualifiedInterval.*.range.high.value": "qualifiedInterval.*.range.high.value",
  validCodedValueSet: "validCodedValueSet.reference",
  "validCodedValueSet.reference": "validCodedValueSet.reference",
  normalCodedValueSet: "normalCodedValueSet.reference",
  "normalCodedValueSet.reference": "normalCodedValueSet.reference",
  abnormalCodedValueSet: "abnormalCodedValueSet.reference",
  "abnormalCodedValueSet.reference": "abnormalCodedValueSet.reference",
  criticalCodedValueSet: "criticalCodedValueSet.reference",
  "criticalCodedValueSet.reference": "criticalCodedValueSet.reference",
};

const matchesSearch = (item: ObservationDefinition, q: string): boolean => {
  const needle = q.toLowerCase();
  const candidates: (string | undefined)[] = [
    item.preferredReportName,
    item.code.text,
    ...item.code.coding.flatMap((c) => [c.display, c.code]),
    ...item.categories.flatMap((cat) => [cat.text, ...cat.coding.flatMap((c) => [c.display, c.code])]),
  ];
  return candidates.some((value) => value?.toLowerCase().includes(needle));
};

const FETCH_BATCH = 200;
/** The most pages one search reads, so a very large list can never keep a request busy (2000 definitions). */
const MAX_BATCHES = 10;

/** Services from the FHIR gateway over GraphQL for ObservationDefinition. */
export class ObservationDefinitionsGraphqlService implements ObservationDefinitionsService {
  constructor(private readonly gateway: GraphQLClient) {}

  async list(actor: Actor, query: ListObservationDefinitionsQuery): Promise<Page<ObservationDefinition>> {
    const hasClientFilter = Boolean(query.search) || query.dataTypes.length > 0;
    const sort = toFhirSort(query.sort);

    if (!hasClientFilter) {
      const data = await this.gateway.execute(
        searchObservationDefinitions({
          count: query.pageSize,
          offset: (query.page - 1) * query.pageSize,
          sort,
        }),
        actor,
      );
      const result = data.searchFhirObservationDefinitions;
      const items = result.observationDefinitions.map(toObservationDefinition);
      return { items, total: result.total ?? items.length };
    }

    const items: ObservationDefinition[] = [];
    let offset = 0;
    for (let batchNumber = 0; batchNumber < MAX_BATCHES; batchNumber++) {
      const data = await this.gateway.execute(
        searchObservationDefinitions({ count: FETCH_BATCH, offset, sort }),
        actor,
      );
      const result = data.searchFhirObservationDefinitions;
      const batch = result.observationDefinitions.map(toObservationDefinition);
      items.push(...batch);
      const total = result.total;
      if (batch.length < FETCH_BATCH || (total !== null && total !== undefined && items.length >= total)) break;
      offset += FETCH_BATCH;
    }

    const filtered = items.filter((item) => {
      if (query.search && !matchesSearch(item, query.search)) return false;
      if (query.dataTypes.length > 0 && !query.dataTypes.some((dt) => item.permittedDataType.includes(dt))) {
        return false;
      }
      return true;
    });
    const start = (query.page - 1) * query.pageSize;
    return { items: filtered.slice(start, start + query.pageSize), total: filtered.length };
  }

  async get(actor: Actor, id: string): Promise<ObservationDefinition> {
    const data = await this.gateway.execute(getObservationDefinition(id), actor);
    if (!data.getFhirObservationDefinition) throw new NotFoundError();
    return toObservationDefinition(data.getFhirObservationDefinition);
  }

  async view(actor: Actor, id: string): Promise<ResourceView<ObservationDefinition>> {
    const data = await this.gateway.execute(getObservationDefinition(id), actor);
    const node = data.getFhirObservationDefinition;
    if (!node) throw new NotFoundError();
    return { entity: toObservationDefinition(node), fhir: toFhirJson("ObservationDefinition", node) };
  }

  async create(actor: Actor, command: ObservationDefinitionCommand): Promise<ObservationDefinition> {
    const data = await this.gateway.execute(createObservationDefinition(toFhirInput(command)), actor, {
      fieldMap: FIELD_MAP,
    });
    return toObservationDefinition(data.createFhirObservationDefinition);
  }

  async createFromFhir(actor: Actor, resource: Record<string, unknown>): Promise<ObservationDefinition> {
    const data = await this.gateway.execute(createObservationDefinition(resource), actor);
    return toObservationDefinition(data.createFhirObservationDefinition);
  }

  async update(actor: Actor, id: string, command: ObservationDefinitionCommand): Promise<ObservationDefinition> {
    const data = await this.gateway.execute(updateObservationDefinition(id, toFhirPatch(command)), actor, {
      fieldMap: FIELD_MAP,
    });
    return toObservationDefinition(data.updateFhirObservationDefinition);
  }

  /**
   * The tests that ask for this definition's result (`ActivityDefinition.observationResultRequirement`). Deleting it would
   * silently remove a result row from each of them, so the delete is refused while any exist. The mode is ignored: a
   * definition has no status to switch off, so only `delete` can matter. A user who may not read tests gets an empty answer (the check then covers what
   * they can see), the same as the other dependency checks.
   */
  async dependencies(actor: Actor, id: string): Promise<DependencyReport> {
    const items: { id: string; name: string }[] = [];
    try {
      for (let offset = 0, batchNumber = 0; batchNumber < MAX_BATCHES; batchNumber++, offset += FETCH_BATCH) {
        const data = await this.gateway.execute(searchActivityDefinitionRequirements({ count: FETCH_BATCH, offset }), actor);
        const result = data.searchFhirActivityDefinitions;
        items.push(...testsAskingFor(result.activityDefinitions, id));
        if (result.activityDefinitions.length < FETCH_BATCH || offset + FETCH_BATCH >= (result.total ?? 0)) break;
      }
    } catch (error) {
      if (error instanceof AppError && error.code === "FORBIDDEN") return { groups: [] };
      throw error;
    }
    return { groups: items.length > 0 ? [{ kind: "activityDefinition", total: items.length, items: items.slice(0, 5) }] : [] };
  }

  async delete(actor: Actor, id: string): Promise<void> {
    await this.gateway.execute(deleteObservationDefinition(id), actor);
  }
}
