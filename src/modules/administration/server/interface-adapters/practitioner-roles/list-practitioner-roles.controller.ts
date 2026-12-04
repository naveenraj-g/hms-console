import "server-only";

import { getActor } from "@/modules/shared/server/auth/actor";
import { listPage, toListQuery } from "@/modules/shared/server/fhir/resource-service";
import type { TableQuery } from "@/modules/shared/entities/table/search-params";
import { practitionerRolesQueryConfig, type PractitionerRoleRow } from "../../../entities/practitioner-role";
import type { PractitionerRoleSortField } from "../../domain/practitioner-roles.service";
import { administration } from "../../di/administration.container";
import { toPractitionerRoleRow } from "./practitioner-role.presenter";

export interface PractitionerRolesPage {
  rows: PractitionerRoleRow[];
  /** PractitionerRoles matching the query, across all pages. */
  rowCount: number;
}

/** Entry point for a page: one page of practitionerRoles, already filtered and sorted by the FHIR server. */
export async function listPractitionerRolesController(query: TableQuery): Promise<PractitionerRolesPage> {
  const actor = await getActor();
  const list = administration("ListPractitionerRoles");
  const page = await listPage((q) => list(actor, q), toListQuery<PractitionerRoleSortField>(query, practitionerRolesQueryConfig));
  return { rows: page.items.map(toPractitionerRoleRow), rowCount: page.total };
}
