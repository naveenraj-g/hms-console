import type { Actor } from "@/modules/shared/entities/auth/actor";
import type { ResourceView } from "@/modules/shared/server/fhir/resource-service";
import type { CareTeam } from "../../entities/care-team";
import type { Page } from "./organizations.service";

export type CareTeamSortField = "lastUpdated";

export interface ListCareTeamsQuery {
  search: string;
  page: number;
  pageSize: number;
  sort?: { field: CareTeamSortField; desc: boolean };
}

/**
 * What the application needs from CareTeam data (the "port"); the tenant comes from the actor's token.
 * Only reading so far. Add `create`, `update` and `delete` here, and in the GraphQL service, when the forms are built.
 */
export interface CareTeamsService {
  list(actor: Actor, query: ListCareTeamsQuery): Promise<Page<CareTeam>>;
  /** One record for the quick-view drawer: the entity and its FHIR JSON, from one read. */
  view(actor: Actor, id: string): Promise<ResourceView<CareTeam>>;
}
