import type { Actor } from "@/modules/shared/entities/auth/actor";
import type { ResourceView } from "@/modules/shared/server/fhir/resource-service";
import type {
  PlanDefinition,
  PlanDefinitionStatus,
  TPlanDefinitionForm,
} from "../../entities/plan-definition";
import type { Page } from "./organizations.service";

export type PlanDefinitionSortField = "title" | "name" | "lastUpdated";

export interface ListPlanDefinitionsQuery {
  search: string;
  statuses: PlanDefinitionStatus[];
  page: number;
  pageSize: number;
  sort?: { field: PlanDefinitionSortField; desc: boolean };
}

/** What a user can set on a plan definition: the same model the form edits. */
export type PlanDefinitionCommand = TPlanDefinitionForm;

/** What the application needs from PlanDefinition data (the "port"); tenant comes from the actor's token. */
export interface PlanDefinitionsService {
  list(actor: Actor, query: ListPlanDefinitionsQuery): Promise<Page<PlanDefinition>>;
  get(actor: Actor, id: string): Promise<PlanDefinition>;
  /** One record for the quick-view drawer: the entity and its FHIR JSON, from one read. */
  view(actor: Actor, id: string): Promise<ResourceView<PlanDefinition>>;
  create(actor: Actor, command: PlanDefinitionCommand): Promise<PlanDefinition>;
  /** Creates a record from a FHIR resource as it is (checked to be a PlanDefinition, without `id` and `meta`). */
  createFromFhir(actor: Actor, resource: Record<string, unknown>): Promise<PlanDefinition>;
  /** Replaces what the form edits; elements left empty are removed from the record. */
  update(actor: Actor, id: string, command: PlanDefinitionCommand): Promise<PlanDefinition>;
  delete(actor: Actor, id: string): Promise<void>;
}
