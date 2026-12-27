import "server-only";
import { dateRangeToInstants } from "@/modules/shared/entities/table/date-range";

import { getActor } from "@/modules/shared/server/auth/actor";
import { listPage, toListQuery } from "@/modules/shared/server/fhir/resource-service";
import type { Discipline } from "@/modules/shared/entities/diagnostics/order";
import type { TableQuery } from "@/modules/shared/entities/table/search-params";
import { labPatientsQueryConfig, type LabPatientSort } from "../../../entities/lab-patient";
import { laboratory } from "../../di";

/** One page of the clinic's patients (search by name or identifier happens on the FHIR server). */
export async function listLabPatientsController(query: TableQuery) {
  const actor = await getActor();
  const list = laboratory("ListLabPatients");
  const page = await listPage((q) => list(actor, q), toListQuery<LabPatientSort>(query, labPatientsQueryConfig));
  return { rows: page.items, rowCount: page.total };
}

/** One patient with their orders at this desk, narrowed by the page's filters (the "from~to" ordered range, the payment states). */
export async function getPatientDeskController(discipline: Discipline, patientId: string, filters: { ordered?: string; payment?: string[] } = {}) {
  const actor = await getActor();
  const patient = await laboratory("GetLabPatient")(actor, patientId);
  const orders = await laboratory("ListPatientOrders")(actor, patient.id, discipline, { ordered: dateRangeToInstants(filters.ordered), payment: filters.payment });
  return { patient, orders };
}
