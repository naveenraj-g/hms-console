import type { Actor } from "@/modules/shared/entities/auth/actor";
import { NotFoundError } from "@/modules/shared/server/errors";
import type { ListQuery, Page } from "@/modules/shared/server/fhir/resource-service";
import type { GraphQLClient } from "@/modules/shared/server/graphql";
import type { Slot, TSlotForm } from "../../../entities/slot";
import type { SlotsService, SlotSortField } from "../../domain/slots.service";
import { createSlot, deleteSlot, getSlot, searchSlots, updateSlot } from "./slot.documents";
import { FIELD_MAP, searchParams, sortParam, toSlot, toFhirInput, toFhirPatch } from "./slot.mapper";

/** Slots from the FHIR gateway over GraphQL: knows the documents and the FHIR mapping, nothing about pages or forms. */
export class SlotsGraphqlService implements SlotsService {
  constructor(private readonly gateway: GraphQLClient) {}

  async list(actor: Actor, query: ListQuery<SlotSortField>): Promise<Page<Slot>> {
    const params = searchParams(query);
    const data = await this.gateway.execute(
      searchSlots({
        params: params.length > 0 ? params : undefined,
        count: query.pageSize,
        offset: (query.page - 1) * query.pageSize,
        sort: sortParam(query.sort),
      }),
      actor,
    );
    const result = data.searchFhirSlots;
    return { items: result.slots.map(toSlot), total: result.total ?? result.slots.length };
  }

  async get(actor: Actor, id: string): Promise<Slot> {
    const data = await this.gateway.execute(getSlot(id), actor);
    if (!data.getFhirSlot) throw new NotFoundError();
    return toSlot(data.getFhirSlot);
  }

  async create(actor: Actor, command: TSlotForm): Promise<Slot> {
    const data = await this.gateway.execute(createSlot(toFhirInput(command)), actor, { fieldMap: FIELD_MAP });
    return toSlot(data.createFhirSlot);
  }

  async createFromFhir(actor: Actor, resource: Record<string, unknown>): Promise<Slot> {
    // No field map: the FHIR server's errors keep their element paths (there is no form to put them on).
    const data = await this.gateway.execute(createSlot(resource), actor);
    return toSlot(data.createFhirSlot);
  }

  async update(actor: Actor, id: string, command: TSlotForm): Promise<Slot> {
    const data = await this.gateway.execute(updateSlot(id, toFhirPatch(command)), actor, { fieldMap: FIELD_MAP });
    return toSlot(data.updateFhirSlot);
  }

  async delete(actor: Actor, id: string): Promise<void> {
    await this.gateway.execute(deleteSlot(id), actor);
  }
}
