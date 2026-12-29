import type { Actor } from "@/modules/shared/entities/auth/actor";
import type { ResourceView } from "@/modules/shared/server/fhir/resource-service";
import type { DeviceDefinition, TDeviceDefinitionForm } from "../../entities/device-definition";
import type { Page } from "./organizations.service";

export type DeviceDefinitionSortField = "lastUpdated";

export interface ListDeviceDefinitionsQuery {
  search: string;
  page: number;
  pageSize: number;
  sort?: { field: DeviceDefinitionSortField; desc: boolean };
}

export type DeviceDefinitionCommand = TDeviceDefinitionForm;

/**
 * What the application needs from DeviceDefinition data (the "port"); the tenant comes from the actor's token.
 */
export interface DeviceDefinitionsService {
  list(actor: Actor, query: ListDeviceDefinitionsQuery): Promise<Page<DeviceDefinition>>;
  get(actor: Actor, id: string): Promise<DeviceDefinition>;
  /** One record for the quick-view drawer: the entity and its FHIR JSON, from one read. */
  view(actor: Actor, id: string): Promise<ResourceView<DeviceDefinition>>;
  create(actor: Actor, input: DeviceDefinitionCommand): Promise<DeviceDefinition>;
  createFromFhir(actor: Actor, resource: Record<string, unknown>): Promise<DeviceDefinition>;
  update(actor: Actor, id: string, input: DeviceDefinitionCommand): Promise<DeviceDefinition>;
  delete(actor: Actor, id: string): Promise<void>;
}
