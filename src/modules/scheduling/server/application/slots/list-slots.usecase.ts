import type { Actor } from "@/modules/shared/entities/auth/actor";
import { boundedQuery, type ListQuery, type Page } from "@/modules/shared/server/fhir/resource-service";
import type { Slot } from "../../../entities/slot";
import type { SlotsService, SlotSortField } from "../../domain/slots.service";

/** Lists slots; the search text is trimmed and the page and page size are kept within bounds. */
export const listSlotsUseCase =
  (service: SlotsService) =>
  (actor: Actor, query: ListQuery<SlotSortField>): Promise<Page<Slot>> =>
    service.list(actor, boundedQuery(query));

export type ListSlots = ReturnType<typeof listSlotsUseCase>;
