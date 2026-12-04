import "server-only";

import { getActor } from "@/modules/shared/server/auth/actor";
import { listPage, toListQuery } from "@/modules/shared/server/fhir/resource-service";
import type { TableQuery } from "@/modules/shared/entities/table/search-params";
import { slotsQueryConfig, type SlotRow } from "../../../entities/slot";
import type { SlotSortField } from "../../domain/slots.service";
import { scheduling } from "../../di/scheduling.container";
import { toSlotRow } from "./slot.presenter";

export interface SlotsPage {
  rows: SlotRow[];
  /** Slots matching the query, across all pages. */
  rowCount: number;
}

/** Entry point for a page: one page of slots, already filtered and sorted by the FHIR server. */
export async function listSlotsController(query: TableQuery): Promise<SlotsPage> {
  const actor = await getActor();
  const list = scheduling("ListSlots");
  const page = await listPage((q) => list(actor, q), toListQuery<SlotSortField>(query, slotsQueryConfig));
  return { rows: page.items.map(toSlotRow), rowCount: page.total };
}
