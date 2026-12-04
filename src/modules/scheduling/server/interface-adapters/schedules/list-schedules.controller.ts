import "server-only";

import { getActor } from "@/modules/shared/server/auth/actor";
import { listPage, toListQuery } from "@/modules/shared/server/fhir/resource-service";
import type { TableQuery } from "@/modules/shared/entities/table/search-params";
import { schedulesQueryConfig, type ScheduleRow } from "../../../entities/schedule";
import type { ScheduleSortField } from "../../domain/schedules.service";
import { scheduling } from "../../di/scheduling.container";
import { toScheduleRow } from "./schedule.presenter";

export interface SchedulesPage {
  rows: ScheduleRow[];
  /** Schedules matching the query, across all pages. */
  rowCount: number;
}

/** Entry point for a page: one page of schedules, already filtered and sorted by the FHIR server. */
export async function listSchedulesController(query: TableQuery): Promise<SchedulesPage> {
  const actor = await getActor();
  const list = scheduling("ListSchedules");
  const page = await listPage((q) => list(actor, q), toListQuery<ScheduleSortField>(query, schedulesQueryConfig));
  return { rows: page.items.map(toScheduleRow), rowCount: page.total };
}
