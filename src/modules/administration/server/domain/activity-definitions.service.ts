import type { Actor } from "@/modules/shared/entities/auth/actor";
import type { DependencyCheckable } from "@/modules/shared/server/fhir/hierarchy";
import type { ResourceView } from "@/modules/shared/server/fhir/resource-service";
import type {
  ActivityDefinition,
  ActivityStatus,
  TActivityDefinitionForm,
} from "../../entities/activity-definition";
import type { Page } from "./organizations.service";

export type ActivityDefinitionSortField = "title" | "name" | "lastUpdated";

export interface ListActivityDefinitionsQuery {
  search: string;
  statuses: ActivityStatus[];
  page: number;
  pageSize: number;
  sort?: { field: ActivityDefinitionSortField; desc: boolean };
}

/** What a user can set on an activity definition: the same model the form edits. */
export type ActivityDefinitionCommand = TActivityDefinitionForm;

/** What the application needs from ActivityDefinition data (the "port"); tenant comes from the actor's token. */
export interface ActivityDefinitionsService extends DependencyCheckable {
  list(actor: Actor, query: ListActivityDefinitionsQuery): Promise<Page<ActivityDefinition>>;
  get(actor: Actor, id: string): Promise<ActivityDefinition>;
  /** One record for the quick-view drawer: the entity and its FHIR JSON, from one read. */
  view(actor: Actor, id: string): Promise<ResourceView<ActivityDefinition>>;
  create(actor: Actor, command: ActivityDefinitionCommand): Promise<ActivityDefinition>;
  /** Creates a record from a FHIR R4 resource as it is (checked to be an ActivityDefinition, without `id` and `meta`). */
  createFromFhir(actor: Actor, resource: Record<string, unknown>): Promise<ActivityDefinition>;
  /** Replaces what the form edits; elements left empty are removed from the record. */
  update(actor: Actor, id: string, command: ActivityDefinitionCommand): Promise<ActivityDefinition>;
  delete(actor: Actor, id: string): Promise<void>;
}
