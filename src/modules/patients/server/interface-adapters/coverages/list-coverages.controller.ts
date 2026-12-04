import "server-only";

import { getActor } from "@/modules/shared/server/auth/actor";
import { listPage, toListQuery } from "@/modules/shared/server/fhir/resource-service";
import type { TableQuery } from "@/modules/shared/entities/table/search-params";
import { coveragesQueryConfig, type CoverageRow } from "../../../entities/coverage";
import type { CoverageSortField } from "../../domain/coverages.service";
import { patients } from "../../di/patients.container";
import { toCoverageRow } from "./coverage.presenter";

export interface CoveragesPage {
  rows: CoverageRow[];
  /** Coverages matching the query, across all pages. */
  rowCount: number;
}

/** Entry point for a page: one page of coverages, already filtered and sorted by the FHIR server. */
export async function listCoveragesController(query: TableQuery): Promise<CoveragesPage> {
  const actor = await getActor();
  const list = patients("ListCoverages");
  const page = await listPage((q) => list(actor, q), toListQuery<CoverageSortField>(query, coveragesQueryConfig));
  return { rows: page.items.map(toCoverageRow), rowCount: page.total };
}
