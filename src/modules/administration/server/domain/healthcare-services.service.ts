import type { ResourceView } from "@/modules/shared/server/fhir/resource-service";
import type { Actor } from "@/modules/shared/entities/auth/actor";
import type { HealthcareService, THealthcareServiceForm } from "../../entities/healthcare-service";
import type { Page } from "./organizations.service";

export type HealthcareServiceSortField = "name" | "lastUpdated";

export interface ListHealthcareServicesQuery {
  /** Matches anywhere in the name. */
  search: string;
  /** `true` and/or `false`; empty means both. */
  active: boolean[];
  /** 1-based. */
  page: number;
  pageSize: number;
  sort?: { field: HealthcareServiceSortField; desc: boolean };
}

/** What a user can set on a service: the same model the form edits. */
export type HealthcareServiceCommand = THealthcareServiceForm;

/** What the application needs from HealthcareService data (the "port"); the tenant comes from the actor's token. */
export interface HealthcareServicesService {
  list(actor: Actor, query: ListHealthcareServicesQuery): Promise<Page<HealthcareService>>;
  get(actor: Actor, id: string): Promise<HealthcareService>;
  /** One record for the quick-view drawer: the entity and its FHIR JSON, from one read. */
  view(actor: Actor, id: string): Promise<ResourceView<HealthcareService>>;
  create(actor: Actor, command: HealthcareServiceCommand): Promise<HealthcareService>;
  /** Creates a record from a FHIR R4 resource as it is (already checked to be a HealthcareService, without `id` and `meta`). */
  createFromFhir(actor: Actor, resource: Record<string, unknown>): Promise<HealthcareService>;
  /** Replaces what the form edits; elements left empty are removed from the record. */
  update(actor: Actor, id: string, command: HealthcareServiceCommand): Promise<HealthcareService>;
  delete(actor: Actor, id: string): Promise<void>;
}
