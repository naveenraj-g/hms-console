import type { Actor } from "@/modules/shared/entities/auth/actor";
import type { ResourceView } from "@/modules/shared/server/fhir/resource-service";
import type { DependencyCheckable } from "@/modules/shared/server/fhir/hierarchy";
import type {
  ObservationDataType,
  ObservationDefinition,
  TObservationDefinitionForm,
} from "../../entities/observation-definition";
import type { Page } from "./organizations.service";

export type ObservationDefinitionSortField = "lastUpdated";

export interface ListObservationDefinitionsQuery {
  /** Matches preferredReportName, code text, or code display/code (client-filtered when gateway lacks search params). */
  search: string;
  /** Filter by permittedDataType; empty means all. */
  dataTypes: ObservationDataType[];
  /** 1-based. */
  page: number;
  pageSize: number;
  sort?: { field: ObservationDefinitionSortField; desc: boolean };
}

/** What a user can set on an observation definition: the same model the form edits. */
export type ObservationDefinitionCommand = TObservationDefinitionForm;

/** What the application needs from ObservationDefinition data (the "port"); tenant comes from the actor's token. */
export interface ObservationDefinitionsService extends DependencyCheckable {
  list(actor: Actor, query: ListObservationDefinitionsQuery): Promise<Page<ObservationDefinition>>;
  get(actor: Actor, id: string): Promise<ObservationDefinition>;
  /** One record for the quick-view drawer: the entity and its FHIR JSON, from one read. */
  view(actor: Actor, id: string): Promise<ResourceView<ObservationDefinition>>;
  create(actor: Actor, command: ObservationDefinitionCommand): Promise<ObservationDefinition>;
  /** Creates a record from a FHIR R4 resource as it is (checked to be an ObservationDefinition, without `id` and `meta`). */
  createFromFhir(actor: Actor, resource: Record<string, unknown>): Promise<ObservationDefinition>;
  /** Replaces what the form edits; elements left empty are removed from the record. */
  update(actor: Actor, id: string, command: ObservationDefinitionCommand): Promise<ObservationDefinition>;
  delete(actor: Actor, id: string): Promise<void>;
}
