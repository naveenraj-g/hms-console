import "server-only";

import type { ResourceView } from "@/modules/shared/server/fhir/resource-service";
import { getActor } from "@/modules/shared/server/auth/actor";
import type { Medication } from "../../../entities/medication";
import { administration } from "../../di";

/** Entry point for the quick-view drawer: one medication, and its FHIR JSON. */
export async function viewMedicationController(id: string): Promise<ResourceView<Medication>> {
  return administration("ViewMedication")(await getActor(), id);
}
