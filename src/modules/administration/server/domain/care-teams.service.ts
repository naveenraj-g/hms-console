import type { Actor } from "@/modules/shared/entities/auth/actor";
import type { ResourceView } from "@/modules/shared/server/fhir/resource-service";
import type { CareTeam, TCareTeamForm } from "../../entities/care-team";
import type { Page } from "./organizations.service";

export type CareTeamSortField = "lastUpdated";

export interface ListCareTeamsQuery {
  search: string;
  statuses: string[];
  page: number;
  pageSize: number;
  sort?: { field: CareTeamSortField; desc: boolean };
}

export type CareTeamCommand = TCareTeamForm;

/**
 * What the application needs from CareTeam data (the "port"); the tenant comes from the actor's token.
 */
export interface CareTeamsService {
  list(actor: Actor, query: ListCareTeamsQuery): Promise<Page<CareTeam>>;
  get(actor: Actor, id: string): Promise<CareTeam>;
  /** One record for the quick-view drawer: the entity and its FHIR JSON, from one read. */
  view(actor: Actor, id: string): Promise<ResourceView<CareTeam>>;
  create(actor: Actor, input: CareTeamCommand): Promise<CareTeam>;
  createFromFhir(actor: Actor, resource: Record<string, unknown>): Promise<CareTeam>;
  update(actor: Actor, id: string, input: CareTeamCommand): Promise<CareTeam>;
  delete(actor: Actor, id: string): Promise<void>;
}
