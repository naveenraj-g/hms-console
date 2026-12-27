import type { Actor } from "@/modules/shared/entities/auth/actor";
import { NotFoundError } from "@/modules/shared/server/errors";
import { toFhirJson } from "@/modules/shared/server/fhir/fhir-json";
import type { ResourceView } from "@/modules/shared/server/fhir/resource-service";
import type { GraphQLClient } from "@/modules/shared/server/graphql";
import type { Medication } from "../../../entities/medication";
import type { ListMedicationsQuery, MedicationsService } from "../../domain/medications.service";
import type { Page } from "../../domain/organizations.service";
import { getMedication, searchMedications } from "./medication.documents";
import { toFhirSort, toMedication } from "./medication.mapper";

const FETCH_BATCH = 200;
/** The most pages a text search reads, so a very large list can never keep a request busy (2000 medications). */
const SEARCH_BATCHES = 10;

const matchesSearch = (item: Medication, q: string): boolean => {
  const needle = q.toLowerCase();
  const candidates: (string | undefined)[] = [
    item.code.text,
    ...item.code.coding.flatMap((c) => [c.display, c.code]),
    item.form.text,
    item.manufacturer.display,
    ...item.identifier.map((i) => i.value),
    ...item.ingredients.map((i) => i.item),
  ];
  return candidates.some((value) => value?.toLowerCase().includes(needle));
};

/** Medication from the FHIR gateway over GraphQL. */
export class MedicationsGraphqlService implements MedicationsService {
  constructor(private readonly gateway: GraphQLClient) {}

  async list(actor: Actor, query: ListMedicationsQuery): Promise<Page<Medication>> {
    const sort = toFhirSort(query.sort);
    if (!query.search) {
      const data = await this.gateway.execute(
        searchMedications({ count: query.pageSize, offset: (query.page - 1) * query.pageSize, sort }),
        actor,
      );
      const result = data.searchFhirMedications;
      const items = result.medications.map(toMedication);
      return { items, total: result.total ?? items.length };
    }

    // The gateway has no free-text search on a medication, so a search reads up to SEARCH_BATCHES pages and filters here.
    const items: Medication[] = [];
    for (let batchNumber = 0, offset = 0; batchNumber < SEARCH_BATCHES; batchNumber++, offset += FETCH_BATCH) {
      const data = await this.gateway.execute(searchMedications({ count: FETCH_BATCH, offset, sort }), actor);
      const result = data.searchFhirMedications;
      items.push(...result.medications.map(toMedication));
      if (result.medications.length < FETCH_BATCH || items.length >= (result.total ?? 0)) break;
    }
    const filtered = items.filter((item) => matchesSearch(item, query.search));
    const start = (query.page - 1) * query.pageSize;
    return { items: filtered.slice(start, start + query.pageSize), total: filtered.length };
  }

  async view(actor: Actor, id: string): Promise<ResourceView<Medication>> {
    const data = await this.gateway.execute(getMedication(id), actor);
    const node = data.getFhirMedication;
    if (!node) throw new NotFoundError();
    return { entity: toMedication(node), fhir: toFhirJson("Medication", node) };
  }
}
