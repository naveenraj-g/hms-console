import "server-only";

import { getActor } from "@/modules/shared/server/auth/actor";
import { listPage, toListQuery } from "@/modules/shared/server/fhir/resource-service";
import type { TableQuery } from "@/modules/shared/entities/table/search-params";
import { pharmacyPatientsQueryConfig, type PharmacyPatientSort } from "../../../entities/pharmacy-patient";
import { pharmacy } from "../../di";

/** One page of the clinic's patients (search by name or full identifier happens on the FHIR server). */
export async function listPharmacyPatientsController(query: TableQuery) {
  const actor = await getActor();
  const list = pharmacy("ListPharmacyPatients");
  const page = await listPage((q) => list(actor, q), toListQuery<PharmacyPatientSort>(query, pharmacyPatientsQueryConfig));
  return { rows: page.items, rowCount: page.total };
}

export async function getMeController() {
  return pharmacy("GetMe")(await getActor());
}
