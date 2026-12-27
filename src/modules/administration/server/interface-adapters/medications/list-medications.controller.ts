import "server-only";

import { getActor } from "@/modules/shared/server/auth/actor";
import type { TableQuery } from "@/modules/shared/entities/table/search-params";
import { lastPage } from "@/modules/shared/entities/table/search-params";
import type { MedicationRow } from "../../../entities/medication";
import type { ListMedicationsQuery, MedicationSortField } from "../../domain/medications.service";
import { administration } from "../../di";
import { toMedicationRow } from "./medication.presenter";

export interface MedicationsPage {
  rows: MedicationRow[];
  /** Medications matching the query, across all pages. */
  rowCount: number;
}

const SORT_FIELDS: readonly MedicationSortField[] = ["lastUpdated"];

function toDomainQuery(query: TableQuery): ListMedicationsQuery {
  const first = query.sort[0];
  return {
    search: query.q,
    statuses: query.filters.status ?? [],
    page: query.page,
    pageSize: query.pageSize,
    sort:
      first && SORT_FIELDS.includes(first.id as MedicationSortField)
        ? { field: first.id as MedicationSortField, desc: first.desc }
        : undefined,
  };
}

/** Entry point for a page: one page of medications. */
export async function listMedicationsController(query: TableQuery): Promise<MedicationsPage> {
  const actor = await getActor();
  const list = administration("ListMedications");
  const domainQuery = toDomainQuery(query);

  let page = await list(actor, domainQuery);
  const last = lastPage(page.total, query.pageSize);
  if (page.items.length === 0 && page.total > 0 && query.page > last) {
    page = await list(actor, { ...domainQuery, page: last });
  }
  return { rows: page.items.map(toMedicationRow), rowCount: page.total };
}
