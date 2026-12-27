import type { Actor } from "@/modules/shared/entities/auth/actor";
import { NotFoundError } from "@/modules/shared/server/errors";
import { IDENTIFIER_KEYS, elements } from "@/modules/shared/server/fhir/field-map";
import { toFhirJson } from "@/modules/shared/server/fhir/fhir-json";
import type { ResourceView } from "@/modules/shared/server/fhir/resource-service";
import type { GraphQLClient } from "@/modules/shared/server/graphql";
import { medicationIngredientLabel, type Medication } from "../../../entities/medication";
import type {
  ListMedicationsQuery,
  MedicationCommand,
  MedicationsService,
} from "../../domain/medications.service";
import type { Page } from "../../domain/organizations.service";
import {
  createMedication,
  deleteMedication,
  getMedication,
  searchMedications,
  updateMedication,
} from "./medication.documents";
import { toFhirInput, toFhirPatch, toFhirSort, toMedication } from "./medication.mapper";

const concept = (fhir: string, form: string): Record<string, string> => ({
  [`${fhir}.*`]: form,
  [`${fhir}.text`]: form,
  [`${fhir}.coding.*`]: form,
  [`${fhir}.coding.*.code`]: form,
});

const FIELD_MAP: Record<string, string> = {
  status: "status",
  ...concept("code", "code"),
  ...concept("form", "form"),
  "manufacturer.*": "manufacturer",
  "manufacturer.reference": "manufacturer",
  "manufacturer.display": "manufacturer",
  "amount.*": "amount",
  "amount.numerator.*": "amount.numeratorValue",
  "amount.denominator.*": "amount.denominatorValue",
  ...elements("identifier.*", "identifier.*", IDENTIFIER_KEYS),
  "identifier.*.type": "identifier.*.type",
  "ingredient.*.itemCodeableConcept.*": "ingredients.*.itemCodeableConcept",
  "ingredient.*.itemCodeableConcept.text": "ingredients.*.itemCodeableConcept",
  "ingredient.*.itemCodeableConcept.coding.*": "ingredients.*.itemCodeableConcept",
  "ingredient.*.itemReference.*": "ingredients.*.itemReference",
  "ingredient.*.isActive": "ingredients.*.isActive",
  "ingredient.*.strength.*": "ingredients.*.strengthNumeratorValue",
  "ingredient.*.strength.numerator.*": "ingredients.*.strengthNumeratorValue",
  "ingredient.*.strength.denominator.*": "ingredients.*.strengthDenominatorValue",
  "batch.*": "batch.lotNumber",
  "batch.lotNumber": "batch.lotNumber",
  "batch.expirationDate": "batch.expirationDate",
};

const FETCH_BATCH = 200;
/** The most pages a text search reads, so a very large list can never keep a request busy (2000 medications). */
const SEARCH_BATCHES = 10;

const matchesSearch = (item: Medication, q: string): boolean => {
  const needle = q.toLowerCase();
  const candidates: (string | undefined)[] = [
    item.code.text,
    ...item.code.coding.flatMap((c) => [c.display, c.code]),
    item.form.text,
    ...item.form.coding.flatMap((c) => [c.display, c.code]),
    item.manufacturer.display,
    item.manufacturer.reference,
    ...item.identifier.map((i) => i.value),
    ...item.ingredients.map(medicationIngredientLabel),
  ];
  return candidates.some((value) => value?.toLowerCase().includes(needle));
};

/** Medication from the FHIR gateway over GraphQL. */
export class MedicationsGraphqlService implements MedicationsService {
  constructor(private readonly gateway: GraphQLClient) {}

  async list(actor: Actor, query: ListMedicationsQuery): Promise<Page<Medication>> {
    const params: { name: string; value: string }[] = [];
    if (query.statuses.length === 1) params.push({ name: "status", value: query.statuses[0] });
    const sort = toFhirSort(query.sort);
    const useClientFilter = Boolean(query.search) || query.statuses.length > 1;

    if (!useClientFilter) {
      const data = await this.gateway.execute(
        searchMedications({
          params: params.length > 0 ? params : undefined,
          count: query.pageSize,
          offset: (query.page - 1) * query.pageSize,
          sort,
        }),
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
    const filtered = items.filter((item) => {
      if (query.statuses.length > 0 && !query.statuses.includes(item.status)) return false;
      return !query.search || matchesSearch(item, query.search);
    });
    const start = (query.page - 1) * query.pageSize;
    return { items: filtered.slice(start, start + query.pageSize), total: filtered.length };
  }

  async get(actor: Actor, id: string): Promise<Medication> {
    const data = await this.gateway.execute(getMedication(id), actor);
    if (!data.getFhirMedication) throw new NotFoundError();
    return toMedication(data.getFhirMedication);
  }

  async view(actor: Actor, id: string): Promise<ResourceView<Medication>> {
    const data = await this.gateway.execute(getMedication(id), actor);
    const node = data.getFhirMedication;
    if (!node) throw new NotFoundError();
    return { entity: toMedication(node), fhir: toFhirJson("Medication", node) };
  }

  async create(actor: Actor, input: MedicationCommand): Promise<Medication> {
    const data = await this.gateway.execute(createMedication(toFhirInput(input)), actor, { fieldMap: FIELD_MAP });
    return toMedication(data.createFhirMedication);
  }

  async createFromFhir(actor: Actor, resource: Record<string, unknown>): Promise<Medication> {
    const data = await this.gateway.execute(createMedication(resource), actor);
    return toMedication(data.createFhirMedication);
  }

  async update(actor: Actor, id: string, input: MedicationCommand): Promise<Medication> {
    const data = await this.gateway.execute(updateMedication(id, toFhirPatch(input)), actor, { fieldMap: FIELD_MAP });
    return toMedication(data.updateFhirMedication);
  }

  async delete(actor: Actor, id: string): Promise<void> {
    await this.gateway.execute(deleteMedication(id), actor);
  }
}
