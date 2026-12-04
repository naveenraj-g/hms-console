import "server-only";

import type { ResourceView } from "@/modules/shared/server/fhir/resource-service";
import { getActor } from "@/modules/shared/server/auth/actor";
import type { HealthcareService, THealthcareServiceForm, THealthcareServiceUpdate } from "../../../entities/healthcare-service";
import { administration } from "../../di";
import type { HealthcareServiceOption } from "./healthcare-service.option";

/** Entry point for the create action: validated form in, `{ id, name }` out. */
export async function createHealthcareServiceController(form: THealthcareServiceForm): Promise<{ id: string; name: string }> {
  const created = await administration("CreateHealthcareService")(await getActor(), form);
  return { id: created.id, name: created.name };
}

/** Entry point for the update action: the edited form (with the id) in, `{ id, name }` out. */
export async function updateHealthcareServiceController({ id, ...form }: THealthcareServiceUpdate): Promise<{ id: string; name: string }> {
  const updated = await administration("UpdateHealthcareService")(await getActor(), id, form);
  return { id: updated.id, name: updated.name };
}

/** Entry point for the delete action. */
export async function deleteHealthcareServiceController(id: string): Promise<{ id: string }> {
  await administration("DeleteHealthcareService")(await getActor(), id);
  return { id };
}

/** Entry point for the edit page: one service, in the shape the form edits. */
export async function getHealthcareServiceController(id: string): Promise<HealthcareService> {
  return administration("GetHealthcareService")(await getActor(), id);
}

/** Entry point for the "healthcare service" picker (search as you type). */
export async function searchHealthcareServiceOptionsController(text: string): Promise<HealthcareServiceOption[]> {
  return administration("SearchHealthcareServiceOptions")(await getActor(), text);
}

/** Entry point for the quick-view drawer: one healthcare service, and its FHIR JSON. */
export async function viewHealthcareServiceController(id: string): Promise<ResourceView<HealthcareService>> {
  return administration("ViewHealthcareService")(await getActor(), id);
}

/** Entry point for the "create from FHIR JSON" action: the pasted text in, `{ id }` out. */
export async function createHealthcareServiceFromJsonController(json: string): Promise<{ id: string }> {
  const created = await administration("CreateHealthcareServiceFromJson")(await getActor(), json);
  return { id: created.id };
}
