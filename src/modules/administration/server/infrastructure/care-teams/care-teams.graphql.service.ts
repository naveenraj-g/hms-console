import type { Actor } from "@/modules/shared/entities/auth/actor";
import { NotFoundError } from "@/modules/shared/server/errors";
import { toFhirJson } from "@/modules/shared/server/fhir/fhir-json";
import type { ResourceView } from "@/modules/shared/server/fhir/resource-service";
import type { GraphQLClient } from "@/modules/shared/server/graphql";
import type { CareTeam } from "../../../entities/care-team";
import type { CareTeamsService, ListCareTeamsQuery } from "../../domain/care-teams.service";
import type { Page } from "../../domain/organizations.service";
import { getCareTeam, searchCareTeams } from "./care-team.documents";
import { toCareTeam, toFhirSort } from "./care-team.mapper";

const FETCH_BATCH = 200;
/** The most pages a text search reads, so a very large list can never keep a request busy (2000 care teams). */
const SEARCH_BATCHES = 10;

const matchesSearch = (item: CareTeam, q: string): boolean => {
  const needle = q.toLowerCase();
  const candidates: (string | undefined)[] = [
    item.name,
    item.subject.display,
    ...item.category.flatMap((c) => [c.text, ...c.coding.flatMap((coding) => [coding.display, coding.code])]),
    ...item.participants.flatMap((p) => [p.member.display, ...p.roles]),
  ];
  return candidates.some((value) => value?.toLowerCase().includes(needle));
};

/** CareTeam from the FHIR gateway over GraphQL. */
export class CareTeamsGraphqlService implements CareTeamsService {
  constructor(private readonly gateway: GraphQLClient) {}

  async list(actor: Actor, query: ListCareTeamsQuery): Promise<Page<CareTeam>> {
    const sort = toFhirSort(query.sort);
    if (!query.search) {
      const data = await this.gateway.execute(
        searchCareTeams({ count: query.pageSize, offset: (query.page - 1) * query.pageSize, sort }),
        actor,
      );
      const result = data.searchFhirCareTeams;
      const items = result.careTeams.map(toCareTeam);
      return { items, total: result.total ?? items.length };
    }

    // The gateway has no name search on a care team, so a search reads up to SEARCH_BATCHES pages and filters here.
    const items: CareTeam[] = [];
    for (let batchNumber = 0, offset = 0; batchNumber < SEARCH_BATCHES; batchNumber++, offset += FETCH_BATCH) {
      const data = await this.gateway.execute(searchCareTeams({ count: FETCH_BATCH, offset, sort }), actor);
      const result = data.searchFhirCareTeams;
      items.push(...result.careTeams.map(toCareTeam));
      if (result.careTeams.length < FETCH_BATCH || items.length >= (result.total ?? 0)) break;
    }
    const filtered = items.filter((item) => matchesSearch(item, query.search));
    const start = (query.page - 1) * query.pageSize;
    return { items: filtered.slice(start, start + query.pageSize), total: filtered.length };
  }

  async view(actor: Actor, id: string): Promise<ResourceView<CareTeam>> {
    const data = await this.gateway.execute(getCareTeam(id), actor);
    const node = data.getFhirCareTeam;
    if (!node) throw new NotFoundError();
    return { entity: toCareTeam(node), fhir: toFhirJson("CareTeam", node) };
  }
}
