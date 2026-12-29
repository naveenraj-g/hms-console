import type { Actor } from "@/modules/shared/entities/auth/actor";
import { NotFoundError } from "@/modules/shared/server/errors";
import { IDENTIFIER_KEYS, TELECOM_KEYS, elements } from "@/modules/shared/server/fhir/field-map";
import { toFhirJson } from "@/modules/shared/server/fhir/fhir-json";
import type { ResourceView } from "@/modules/shared/server/fhir/resource-service";
import type { GraphQLClient } from "@/modules/shared/server/graphql";
import type { DeviceDefinition } from "../../../entities/device-definition";
import type {
  DeviceDefinitionCommand,
  DeviceDefinitionsService,
  ListDeviceDefinitionsQuery,
} from "../../domain/device-definitions.service";
import type { Page } from "../../domain/organizations.service";
import {
  createDeviceDefinition,
  deleteDeviceDefinition,
  getDeviceDefinition,
  searchDeviceDefinitions,
  updateDeviceDefinition,
} from "./device-definition.documents";
import { toDeviceDefinition, toFhirInput, toFhirPatch, toFhirSort } from "./device-definition.mapper";

const concept = (fhir: string, form: string): Record<string, string> => ({
  [`${fhir}.*`]: form,
  [`${fhir}.text`]: form,
  [`${fhir}.coding.*`]: form,
  [`${fhir}.coding.*.code`]: form,
});

const conceptList = (fhir: string, form: string): Record<string, string> => ({
  [`${fhir}.*`]: `${form}.*`,
  [`${fhir}.*.text`]: `${form}.*`,
  [`${fhir}.*.coding.*`]: `${form}.*`,
  [`${fhir}.*.coding.*.code`]: `${form}.*`,
});

const FIELD_MAP: Record<string, string> = {
  "deviceName.*.name": "deviceName.*.name",
  "deviceName.*.type": "deviceName.*.type",
  ...concept("type", "type"),
  manufacturerString: "manufacturerString",
  "manufacturerReference.*": "manufacturerReference.reference",
  "manufacturerReference.reference": "manufacturerReference.reference",
  "manufacturerReference.display": "manufacturerReference.display",
  modelNumber: "modelNumber",
  "version.*": "version.*",
  "owner.*": "owner.reference",
  "owner.reference": "owner.reference",
  "owner.display": "owner.display",
  "parentDevice.*": "parentDevice.reference",
  "parentDevice.reference": "parentDevice.reference",
  "parentDevice.display": "parentDevice.display",
  "specialization.*.systemType": "specialization.*.systemType",
  "specialization.*.version": "specialization.*.version",
  ...concept("capability.*.type", "capability.*.type"),
  ...conceptList("capability.*.description", "capability.*.description"),
  ...conceptList("safety", "safety"),
  "udiDeviceIdentifier.*.deviceIdentifier": "udiDeviceIdentifier.*.deviceIdentifier",
  "udiDeviceIdentifier.*.issuer": "udiDeviceIdentifier.*.issuer",
  "udiDeviceIdentifier.*.jurisdiction": "udiDeviceIdentifier.*.jurisdiction",
  ...elements("contact.*", "contact.*", TELECOM_KEYS),
  onlineInformation: "onlineInformation",
  url: "url",
  "note.*": "note",
  "note.*.text": "note",
  ...elements("identifier.*", "identifier.*", IDENTIFIER_KEYS),
  "identifier.*.type": "identifier.*.type",
};

const FETCH_BATCH = 200;
const SEARCH_BATCHES = 10;

const matchesSearch = (item: DeviceDefinition, q: string): boolean => {
  const needle = q.toLowerCase();
  const candidates: (string | undefined)[] = [
    ...item.deviceName.map((d) => d.name),
    item.modelNumber,
    item.manufacturerString,
    item.manufacturerReference.display,
    item.type.text,
    ...item.type.coding.flatMap((c) => [c.display, c.code]),
    ...item.identifier.map((i) => i.value),
  ];
  return candidates.some((value) => value?.toLowerCase().includes(needle));
};

/** DeviceDefinition from the FHIR gateway over GraphQL. */
export class DeviceDefinitionsGraphqlService implements DeviceDefinitionsService {
  constructor(private readonly gateway: GraphQLClient) {}

  async list(actor: Actor, query: ListDeviceDefinitionsQuery): Promise<Page<DeviceDefinition>> {
    const sort = toFhirSort(query.sort);
    if (!query.search) {
      const data = await this.gateway.execute(
        searchDeviceDefinitions({ count: query.pageSize, offset: (query.page - 1) * query.pageSize, sort }),
        actor,
      );
      const result = data.searchFhirDeviceDefinitions;
      const items = result.deviceDefinitions.map(toDeviceDefinition);
      return { items, total: result.total ?? items.length };
    }

    const items: DeviceDefinition[] = [];
    for (let batchNumber = 0, offset = 0; batchNumber < SEARCH_BATCHES; batchNumber++, offset += FETCH_BATCH) {
      const data = await this.gateway.execute(
        searchDeviceDefinitions({ count: FETCH_BATCH, offset, sort }),
        actor,
      );
      const result = data.searchFhirDeviceDefinitions;
      items.push(...result.deviceDefinitions.map(toDeviceDefinition));
      if (result.deviceDefinitions.length < FETCH_BATCH || items.length >= (result.total ?? 0)) break;
    }
    const filtered = items.filter((item) => matchesSearch(item, query.search));
    const start = (query.page - 1) * query.pageSize;
    return { items: filtered.slice(start, start + query.pageSize), total: filtered.length };
  }

  async get(actor: Actor, id: string): Promise<DeviceDefinition> {
    const data = await this.gateway.execute(getDeviceDefinition(id), actor);
    if (!data.getFhirDeviceDefinition) throw new NotFoundError();
    return toDeviceDefinition(data.getFhirDeviceDefinition);
  }

  async view(actor: Actor, id: string): Promise<ResourceView<DeviceDefinition>> {
    const data = await this.gateway.execute(getDeviceDefinition(id), actor);
    const node = data.getFhirDeviceDefinition;
    if (!node) throw new NotFoundError();
    return { entity: toDeviceDefinition(node), fhir: toFhirJson("DeviceDefinition", node) };
  }

  async create(actor: Actor, input: DeviceDefinitionCommand): Promise<DeviceDefinition> {
    const data = await this.gateway.execute(createDeviceDefinition(toFhirInput(input)), actor, {
      fieldMap: FIELD_MAP,
    });
    return toDeviceDefinition(data.createFhirDeviceDefinition);
  }

  async createFromFhir(actor: Actor, resource: Record<string, unknown>): Promise<DeviceDefinition> {
    const data = await this.gateway.execute(createDeviceDefinition(resource), actor);
    return toDeviceDefinition(data.createFhirDeviceDefinition);
  }

  async update(actor: Actor, id: string, input: DeviceDefinitionCommand): Promise<DeviceDefinition> {
    const data = await this.gateway.execute(updateDeviceDefinition(id, toFhirPatch(input)), actor, {
      fieldMap: FIELD_MAP,
    });
    return toDeviceDefinition(data.updateFhirDeviceDefinition);
  }

  async delete(actor: Actor, id: string): Promise<void> {
    await this.gateway.execute(deleteDeviceDefinition(id), actor);
  }
}
