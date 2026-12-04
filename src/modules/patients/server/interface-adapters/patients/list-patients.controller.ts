import "server-only";

import { getActor } from "@/modules/shared/server/auth/actor";
import { listPage, toListQuery } from "@/modules/shared/server/fhir/resource-service";
import type { TableQuery } from "@/modules/shared/entities/table/search-params";
import { patientsQueryConfig, type PatientRow } from "../../../entities/patient";
import type { PatientSortField } from "../../domain/patients.service";
import { patients } from "../../di";
import { toPatientRow } from "./patient.presenter";

export interface PatientsPage {
  rows: PatientRow[];
  /** Patients matching the query, across all pages. */
  rowCount: number;
}

/** Entry point for a page: one page of patients, already filtered and sorted by the FHIR server. */
export async function listPatientsController(query: TableQuery): Promise<PatientsPage> {
  const actor = await getActor();
  const list = patients("ListPatients");
  const page = await listPage((q) => list(actor, q), toListQuery<PatientSortField>(query, patientsQueryConfig));
  return { rows: page.items.map(toPatientRow), rowCount: page.total };
}

/** Entry point for a page: one page of the patients linked to the calling user (the "my records" list). */
export async function listMyPatientsController(query: TableQuery): Promise<PatientsPage> {
  const actor = await getActor();
  const list = patients("ListMyPatients");
  const page = await listPage((q) => list(actor, q), toListQuery<PatientSortField>(query, patientsQueryConfig));
  return { rows: page.items.map(toPatientRow), rowCount: page.total };
}
