import type { Actor } from "@/modules/shared/entities/auth/actor";
import type { DependencyCheckable } from "@/modules/shared/server/fhir/hierarchy";
import type { ResourceView } from "@/modules/shared/server/fhir/resource-service";
import type { SpecimenDefinition, TSpecimenDefinitionForm } from "../../entities/specimen-definition";
import type { Page } from "./organizations.service";

export type SpecimenDefinitionSortField = "lastUpdated";

export interface ListSpecimenDefinitionsQuery {
  search: string;
  page: number;
  pageSize: number;
  sort?: { field: SpecimenDefinitionSortField; desc: boolean };
}

/** What a user can set on a specimen definition: the same model the form edits. */
export type SpecimenDefinitionCommand = TSpecimenDefinitionForm;

/** What the application needs from SpecimenDefinition data (the "port"); tenant comes from the actor's token. */
export interface SpecimenDefinitionsService extends DependencyCheckable {
  list(actor: Actor, query: ListSpecimenDefinitionsQuery): Promise<Page<SpecimenDefinition>>;
  get(actor: Actor, id: string): Promise<SpecimenDefinition>;
  /** One record for the quick-view drawer: the entity and its FHIR JSON, from one read. */
  view(actor: Actor, id: string): Promise<ResourceView<SpecimenDefinition>>;
  create(actor: Actor, command: SpecimenDefinitionCommand): Promise<SpecimenDefinition>;
  /** Creates a record from a FHIR R4 resource as it is (checked to be a SpecimenDefinition, without `id` and `meta`). */
  createFromFhir(actor: Actor, resource: Record<string, unknown>): Promise<SpecimenDefinition>;
  /** Replaces what the form edits; elements left empty are removed from the record. */
  update(actor: Actor, id: string, command: SpecimenDefinitionCommand): Promise<SpecimenDefinition>;
  delete(actor: Actor, id: string): Promise<void>;
}

