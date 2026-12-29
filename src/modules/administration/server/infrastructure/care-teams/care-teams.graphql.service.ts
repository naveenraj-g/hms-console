import type { Actor } from "@/modules/shared/entities/auth/actor";
import { NotFoundError } from "@/modules/shared/server/errors";
import { IDENTIFIER_KEYS, elements } from "@/modules/shared/server/fhir/field-map";
import { toFhirJson } from "@/modules/shared/server/fhir/fhir-json";
import type { ResourceView } from "@/modules/shared/server/fhir/resource-service";
import type { GraphQLClient } from "@/modules/shared/server/graphql";
import { careTeamParticipantRoles, type CareTeam } from "../../../entities/care-team";
import type { CareTeamCommand, CareTeamsService, ListCareTeamsQuery } from "../../domain/care-teams.service";
import type { Page } from "../../domain/organizations.service";
import {
  createCareTeam,
  deleteCareTeam,
  getCareTeam,
  searchCareTeams,
  updateCareTeam,
} from "./care-team.documents";
import { toCareTeam, toFhirInput, toFhirPatch, toFhirSort } from "./care-team.mapper";

const conceptList = (fhir: string, form: string): Record<string, string> => ({
  [`${fhir}.*`]: `${form}.*`,
  [`${fhir}.*.text`]: `${form}.*`,
  [`${fhir}.*.coding.*`]: `${form}.*`,
  [`${fhir}.*.coding.*.code`]: `${form}.*`,
});

const FIELD_MAP: Record<string, string> = {
  status: "status",
  name: "name",
  ...conceptList("category", "category"),
  "subject.*": "subject.reference",
  "subject.reference": "subject.reference",
  "subject.display": "subject.display",
  "period.start": "period.start",
  "period.end": "period.end",
  ...conceptList("participant.*.role", "participants.*.role"),
  "participant.*.member.*": "participants.*.member.reference",
  "participant.*.member.reference": "participants.*.member.reference",
  "participant.*.member.display": "participants.*.member.display",
  "participant.*.onBehalfOf.*": "participants.*.onBehalfOf.reference",
  "participant.*.onBehalfOf.reference": "participants.*.onBehalfOf.reference",
  "participant.*.onBehalfOf.display": "participants.*.onBehalfOf.display",
  "participant.*.period.start": "participants.*.period.start",
  "participant.*.period.end": "participants.*.period.end",
  ...conceptList("reasonCode", "reasons"),
  "managingOrganization.*": "managingOrganization.*.reference",
  "managingOrganization.*.reference": "managingOrganization.*.reference",
  "managingOrganization.*.display": "managingOrganization.*.display",
  ...elements("identifier.*", "identifier.*", IDENTIFIER_KEYS),
  "identifier.*.type": "identifier.*.type",
};

const FETCH_BATCH = 200;
/** The most pages a text search reads, so a very large list can never keep a request busy (2000 care teams). */
const SEARCH_BATCHES = 10;

const matchesSearch = (item: CareTeam, q: string): boolean => {
  const needle = q.toLowerCase();
  const candidates: (string | undefined)[] = [
    item.name,
    item.subject.display,
    item.subject.reference,
    ...item.category.flatMap((c) => [c.text, ...c.coding.flatMap((coding) => [coding.display, coding.code])]),
    ...item.participants.flatMap((p) => [p.member.display, p.member.reference, ...careTeamParticipantRoles(p)]),
    ...item.identifier.map((i) => i.value),
  ];
  return candidates.some((value) => value?.toLowerCase().includes(needle));
};

/** CareTeam from the FHIR gateway over GraphQL. */
export class CareTeamsGraphqlService implements CareTeamsService {
  constructor(private readonly gateway: GraphQLClient) {}

  async list(actor: Actor, query: ListCareTeamsQuery): Promise<Page<CareTeam>> {
    const params: { name: string; value: string }[] = [];
    if (query.statuses.length === 1) params.push({ name: "status", value: query.statuses[0] });
    const sort = toFhirSort(query.sort);
    const useClientFilter = Boolean(query.search) || query.statuses.length > 1;

    if (!useClientFilter) {
      const data = await this.gateway.execute(
        searchCareTeams({
          params: params.length > 0 ? params : undefined,
          count: query.pageSize,
          offset: (query.page - 1) * query.pageSize,
          sort,
        }),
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
    const filtered = items.filter((item) => {
      if (query.statuses.length > 0 && !query.statuses.includes(item.status)) return false;
      return !query.search || matchesSearch(item, query.search);
    });
    const start = (query.page - 1) * query.pageSize;
    return { items: filtered.slice(start, start + query.pageSize), total: filtered.length };
  }

  async get(actor: Actor, id: string): Promise<CareTeam> {
    const data = await this.gateway.execute(getCareTeam(id), actor);
    if (!data.getFhirCareTeam) throw new NotFoundError();
    return toCareTeam(data.getFhirCareTeam);
  }

  async view(actor: Actor, id: string): Promise<ResourceView<CareTeam>> {
    const data = await this.gateway.execute(getCareTeam(id), actor);
    const node = data.getFhirCareTeam;
    if (!node) throw new NotFoundError();
    return { entity: toCareTeam(node), fhir: toFhirJson("CareTeam", node) };
  }

  async create(actor: Actor, input: CareTeamCommand): Promise<CareTeam> {
    const data = await this.gateway.execute(createCareTeam(toFhirInput(input)), actor, { fieldMap: FIELD_MAP });
    return toCareTeam(data.createFhirCareTeam);
  }

  async createFromFhir(actor: Actor, resource: Record<string, unknown>): Promise<CareTeam> {
    const data = await this.gateway.execute(createCareTeam(resource), actor);
    return toCareTeam(data.createFhirCareTeam);
  }

  async update(actor: Actor, id: string, input: CareTeamCommand): Promise<CareTeam> {
    const data = await this.gateway.execute(updateCareTeam(id, toFhirPatch(input)), actor, { fieldMap: FIELD_MAP });
    return toCareTeam(data.updateFhirCareTeam);
  }

  async delete(actor: Actor, id: string): Promise<void> {
    await this.gateway.execute(deleteCareTeam(id), actor);
  }
}
