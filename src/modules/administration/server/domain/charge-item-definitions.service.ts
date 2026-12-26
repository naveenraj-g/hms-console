import type { Actor } from "@/modules/shared/entities/auth/actor";
import type { DependencyCheckable } from "@/modules/shared/server/fhir/hierarchy";
import type { ResourceView } from "@/modules/shared/server/fhir/resource-service";
import type {
  ChargeItemDefinition,
  ChargeItemDefinitionStatus,
  TChargeItemDefinitionForm,
} from "../../entities/charge-item-definition";
import type { Page } from "./organizations.service";

export type ChargeItemDefinitionSortField = "title" | "name" | "lastUpdated";

export interface ListChargeItemDefinitionsQuery {
  search: string;
  statuses: ChargeItemDefinitionStatus[];
  page: number;
  pageSize: number;
  sort?: { field: ChargeItemDefinitionSortField; desc: boolean };
}

/** What a user can set on a charge item definition: the same model the form edits. */
export type ChargeItemDefinitionCommand = TChargeItemDefinitionForm;

/** What the application needs from ChargeItemDefinition data (the "port"); tenant comes from the actor's token. */
export interface ChargeItemDefinitionsService extends DependencyCheckable {
  list(actor: Actor, query: ListChargeItemDefinitionsQuery): Promise<Page<ChargeItemDefinition>>;
  get(actor: Actor, id: string): Promise<ChargeItemDefinition>;
  /** One record for the quick-view drawer: the entity and its FHIR JSON, from one read. */
  view(actor: Actor, id: string): Promise<ResourceView<ChargeItemDefinition>>;
  create(actor: Actor, command: ChargeItemDefinitionCommand): Promise<ChargeItemDefinition>;
  /** Creates a record from a FHIR R5 resource as it is (checked to be a ChargeItemDefinition, without `id` and `meta`). */
  createFromFhir(actor: Actor, resource: Record<string, unknown>): Promise<ChargeItemDefinition>;
  /** Replaces what the form edits; elements left empty are removed from the record. */
  update(actor: Actor, id: string, command: ChargeItemDefinitionCommand): Promise<ChargeItemDefinition>;
  delete(actor: Actor, id: string): Promise<void>;
}
