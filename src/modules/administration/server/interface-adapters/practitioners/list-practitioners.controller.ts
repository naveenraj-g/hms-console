import "server-only";

import { getActor } from "@/modules/shared/server/auth/actor";
import { listPage, toListQuery } from "@/modules/shared/server/fhir/resource-service";
import type { TableQuery } from "@/modules/shared/entities/table/search-params";
import { practitionersQueryConfig, type PractitionerRow } from "../../../entities/practitioner";
import type { PractitionerSortField } from "../../domain/practitioners.service";
import { administration } from "../../di";
import { toPractitionerRow } from "./practitioner.presenter";

export interface PractitionersPage {
  rows: PractitionerRow[];
  /** Practitioners matching the query, across all pages. */
  rowCount: number;
}

/** Entry point for a page: one page of practitioners, already filtered and sorted by the FHIR server. */
export async function listPractitionersController(query: TableQuery): Promise<PractitionersPage> {
  const actor = await getActor();
  const list = administration("ListPractitioners");
  const page = await listPage((q) => list(actor, q), toListQuery<PractitionerSortField>(query, practitionersQueryConfig));
  return { rows: page.items.map(toPractitionerRow), rowCount: page.total };
}

/** Entry point for a page: one page of the practitioners linked to the calling user (the "my records" list). */
export async function listMyPractitionersController(query: TableQuery): Promise<PractitionersPage> {
  const actor = await getActor();
  const list = administration("ListMyPractitioners");
  const page = await listPage((q) => list(actor, q), toListQuery<PractitionerSortField>(query, practitionersQueryConfig));
  return { rows: page.items.map(toPractitionerRow), rowCount: page.total };
}
