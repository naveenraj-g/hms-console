import "server-only";

import { getActor } from "@/modules/shared/server/auth/actor";
import { listPage, toListQuery } from "@/modules/shared/server/fhir/resource-service";
import type { TableQuery } from "@/modules/shared/entities/table/search-params";
import { inpatientPatientsQueryConfig, type InpatientPatientSort } from "../../../entities/inpatient-patient";
import { inpatient } from "../../di";

/** One page of the clinic's patients (search by name or full identifier happens on the FHIR server). */
export async function listInpatientPatientsController(query: TableQuery) {
  const actor = await getActor();
  const list = inpatient("ListInpatientPatients");
  const page = await listPage((q) => list(actor, q), toListQuery<InpatientPatientSort>(query, inpatientPatientsQueryConfig));
  return { rows: page.items, rowCount: page.total };
}

export async function getInpatientPatientController(id: string) {
  return inpatient("GetInpatientPatient")(await getActor(), id);
}

export async function getMeController() {
  return inpatient("GetMe")(await getActor());
}
