import type { Actor } from "@/modules/shared/entities/auth/actor";
import type { ResourceView } from "@/modules/shared/server/fhir/resource-service";
import type { Medication, TMedicationForm } from "../../entities/medication";
import type { Page } from "./organizations.service";

export type MedicationSortField = "lastUpdated";

export interface ListMedicationsQuery {
  search: string;
  statuses: string[];
  page: number;
  pageSize: number;
  sort?: { field: MedicationSortField; desc: boolean };
}

export type MedicationCommand = TMedicationForm;

/**
 * What the application needs from Medication data (the "port"); the tenant comes from the actor's token.
 */
export interface MedicationsService {
  list(actor: Actor, query: ListMedicationsQuery): Promise<Page<Medication>>;
  get(actor: Actor, id: string): Promise<Medication>;
  /** One record for the quick-view drawer: the entity and its FHIR JSON, from one read. */
  view(actor: Actor, id: string): Promise<ResourceView<Medication>>;
  create(actor: Actor, input: MedicationCommand): Promise<Medication>;
  createFromFhir(actor: Actor, resource: Record<string, unknown>): Promise<Medication>;
  update(actor: Actor, id: string, input: MedicationCommand): Promise<Medication>;
  delete(actor: Actor, id: string): Promise<void>;
}
