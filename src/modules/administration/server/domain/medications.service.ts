import type { Actor } from "@/modules/shared/entities/auth/actor";
import type { ResourceView } from "@/modules/shared/server/fhir/resource-service";
import type { Medication } from "../../entities/medication";
import type { Page } from "./organizations.service";

export type MedicationSortField = "lastUpdated";

export interface ListMedicationsQuery {
  search: string;
  page: number;
  pageSize: number;
  sort?: { field: MedicationSortField; desc: boolean };
}

/**
 * What the application needs from Medication data (the "port"); the tenant comes from the actor's token.
 * Only reading so far. Add `create`, `update` and `delete` here, and in the GraphQL service, when the forms are built.
 */
export interface MedicationsService {
  list(actor: Actor, query: ListMedicationsQuery): Promise<Page<Medication>>;
  /** One record for the quick-view drawer: the entity and its FHIR JSON, from one read. */
  view(actor: Actor, id: string): Promise<ResourceView<Medication>>;
}
